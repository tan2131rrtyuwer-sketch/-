import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import {
  Donor,
  BloodRequest,
  RequestComment,
  DonationRecord,
  Hospital,
  SuccessStory,
  ReportItem,
} from '../types';

const cleanId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

export const firestoreService = {
  // ---------------- DONORS / USERS ----------------
  async listDonors(): Promise<Donor[]> {
    const path = 'users';
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      return snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name || 'রক্তদাতা',
          bloodGroup: data.bloodGroup || 'O+',
          division: data.division || 'ঢাকা',
          district: data.district || 'ঢাকা',
          upazila: data.upazila || '',
          avatarUrl: data.avatarUrl || '',
          bio: data.bio || '',
          lastDonationDate: data.lastDonationDate || '',
          isAvailable: data.isAvailable !== false,
          isVerified: Boolean(data.isVerified),
          isBlocked: Boolean(data.isBlocked),
          totalDonations: typeof data.totalDonations === 'number' ? data.totalDonations : 0,
          reportCount: typeof data.reportCount === 'number' ? data.reportCount : 0,
          badge: data.badge || 'bronze',
          joinedDate: data.joinedDate || '',
        } as Donor;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getDonorProfile(uid: string): Promise<Donor | null> {
    const path = `users/${uid}`;
    try {
      const docSnap = await getDoc(doc(db, 'users', uid));
      if (!docSnap.exists()) return null;
      const data = docSnap.data();

      let privateData: Record<string, any> = {};
      if (auth.currentUser && auth.currentUser.uid === uid) {
        try {
          const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
          if (privSnap.exists()) {
            privateData = privSnap.data();
          }
        } catch {
          // ignore if private doc not created yet
        }
      }

      return {
        id: docSnap.id,
        name: data.name || 'রক্তদাতা',
        bloodGroup: data.bloodGroup || 'O+',
        division: data.division || 'ঢাকা',
        district: data.district || 'ঢাকা',
        upazila: data.upazila || '',
        avatarUrl: data.avatarUrl || '',
        bio: data.bio || '',
        lastDonationDate: data.lastDonationDate || '',
        isAvailable: data.isAvailable !== false,
        isVerified: Boolean(data.isVerified),
        isBlocked: Boolean(data.isBlocked),
        totalDonations: typeof data.totalDonations === 'number' ? data.totalDonations : 0,
        reportCount: typeof data.reportCount === 'number' ? data.reportCount : 0,
        badge: data.badge || 'bronze',
        joinedDate: data.joinedDate || '',
        phone: privateData.phone || '',
        email: privateData.email || auth.currentUser?.email || '',
        address: privateData.address || '',
        gender: privateData.gender,
        age: privateData.age,
      } as Donor;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async saveDonorProfile(uid: string, donor: Donor): Promise<void> {
    if (!auth.currentUser || auth.currentUser.uid !== uid) return;
    const now = new Date().toISOString();
    const userPath = `users/${uid}`;
    const privPath = `users/${uid}/private/info`;

    try {
      const userRef = doc(db, 'users', uid);
      const existing = await getDoc(userRef);

      const mutablePublicFields = {
        name: (donor.name || 'রক্তদাতা').substring(0, 100),
        bloodGroup: donor.bloodGroup,
        division: (donor.division || 'ঢাকা').substring(0, 50),
        district: (donor.district || 'ঢাকা').substring(0, 50),
        upazila: (donor.upazila || '').substring(0, 50),
        avatarUrl: (donor.avatarUrl || '').substring(0, 500),
        bio: (donor.bio || '').substring(0, 300),
        lastDonationDate: (donor.lastDonationDate || '').substring(0, 20),
        isAvailable: donor.isAvailable !== false,
        isOnline: true,
        isVerified: true,
        totalDonations: Math.max(0, Math.min(500, Math.round(donor.totalDonations || 0))),
        badge: donor.badge || 'bronze',
        joinedDate: (donor.joinedDate || now.split('T')[0]).substring(0, 30),
        lastSeen: now,
        updatedAt: now,
      };

      if (!existing.exists()) {
        await setDoc(userRef, {
          userId: uid,
          ...mutablePublicFields,
          isBlocked: false,
          reportCount: 0,
          createdAt: now,
        });
      } else {
        await updateDoc(userRef, mutablePublicFields);
      }

      const privPayload: Record<string, any> = {
        userId: uid,
        phone: (donor.phone || '').substring(0, 30),
        email: (donor.email || auth.currentUser.email || '').substring(0, 150),
        address: (donor.address || '').substring(0, 300),
        updatedAt: now,
      };
      if (donor.gender && ['male', 'female', 'other'].includes(donor.gender)) {
        privPayload.gender = donor.gender;
      }
      if (typeof donor.age === 'number' && Number.isInteger(donor.age) && donor.age >= 16 && donor.age <= 100) {
        privPayload.age = donor.age;
      }

      await setDoc(doc(db, 'users', uid, 'private', 'info'), privPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${userPath} / ${privPath}`);
    }
  },

  async updateDonorBlockedStatus(uid: string, isBlocked: boolean): Promise<void> {
    const path = `users/${uid}`;
    try {
      await updateDoc(doc(db, 'users', uid), {
        isBlocked,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // ---------------- DONATION HISTORY ----------------
  async listDonations(uid: string): Promise<DonationRecord[]> {
    if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
    const path = `users/${uid}/donations`;
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('date', 'desc'), limit(50))
      );
      return snap.docs.map(d => d.data() as DonationRecord);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async addDonation(uid: string, record: Omit<DonationRecord, 'id'>): Promise<DonationRecord> {
    const id = cleanId('don');
    const path = `users/${uid}/donations/${id}`;
    const newRecord: DonationRecord = {
      id,
      donorId: uid,
      date: record.date.substring(0, 20),
      hospital: record.hospital.substring(0, 200),
      recipientName: (record.recipientName || '').substring(0, 100),
      units: Math.max(1, Math.min(10, Math.round(record.units || 1))),
      notes: (record.notes || '').substring(0, 500),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'donations', id), newRecord);
      return newRecord;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return newRecord;
    }
  },

  // ---------------- BLOOD REQUESTS & COMMENTS ----------------
  async listBloodRequests(): Promise<BloodRequest[]> {
    const path = 'blood_requests';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      );
      return snap.docs.map(d => d.data() as BloodRequest);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createBloodRequest(
    reqData: Omit<BloodRequest, 'id' | 'createdAt' | 'status' | 'isVerified'>
  ): Promise<BloodRequest> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('req');
    const now = new Date().toISOString();
    const path = `blood_requests/${id}`;
    const payload: BloodRequest = {
      id,
      patientName: reqData.patientName.trim().substring(0, 100),
      bloodGroup: reqData.bloodGroup,
      bagsNeeded: Math.max(1, Math.min(20, Math.round(reqData.bagsNeeded || 1))),
      hospitalName: reqData.hospitalName.trim().substring(0, 200),
      hospitalAddress: (reqData.hospitalAddress || '').trim().substring(0, 300),
      district: (reqData.district || 'ঢাকা').substring(0, 50),
      upazila: (reqData.upazila || '').substring(0, 50),
      urgency: reqData.urgency,
      contactPhone: reqData.contactPhone.trim().substring(0, 30),
      altPhone: (reqData.altPhone || '').trim().substring(0, 30),
      reason: (reqData.reason || '').trim().substring(0, 1000),
      status: 'open',
      postedByUserId: auth.currentUser.uid,
      postedByName: (reqData.postedByName || 'রক্তবন্ধু ব্যবহারকারী').trim().substring(0, 100),
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'blood_requests', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async updateBloodRequestStatus(id: string, status: 'open' | 'fulfilled' | 'cancelled'): Promise<void> {
    const path = `blood_requests/${id}`;
    try {
      await updateDoc(doc(db, 'blood_requests', id), {
        status,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteBloodRequest(id: string): Promise<void> {
    const path = `blood_requests/${id}`;
    try {
      await deleteDoc(doc(db, 'blood_requests', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async listRequestComments(requestId: string): Promise<RequestComment[]> {
    const path = `blood_requests/${requestId}/comments`;
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'asc'), limit(50))
      );
      return snap.docs.map(d => d.data() as RequestComment);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async addRequestComment(requestId: string, name: string, text: string): Promise<RequestComment> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('cmt');
    const path = `blood_requests/${requestId}/comments/${id}`;
    const comment: RequestComment = {
      id,
      authorId: auth.currentUser.uid,
      name: (name || 'রক্তদাতা').trim().substring(0, 100),
      text: text.trim().substring(0, 1000),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'blood_requests', requestId, 'comments', id), comment);
      return comment;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return comment;
    }
  },

  // ---------------- SUCCESS STORIES ----------------
  async listStories(): Promise<SuccessStory[]> {
    const path = 'stories';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      );
      return snap.docs.map(d => d.data() as SuccessStory);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createStory(
    story: Omit<SuccessStory, 'id' | 'authorId' | 'likes' | 'createdAt'>
  ): Promise<SuccessStory> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('story');
    const now = new Date().toISOString();
    const path = `stories/${id}`;
    const payload: SuccessStory = {
      id,
      authorId: auth.currentUser.uid,
      patientName: story.patientName.trim().substring(0, 100),
      donorName: story.donorName.trim().substring(0, 100),
      bloodGroup: story.bloodGroup,
      hospital: story.hospital.trim().substring(0, 200),
      district: (story.district || 'ঢাকা').substring(0, 50),
      date: (story.date || now.split('T')[0]).substring(0, 50),
      storyText: story.storyText.trim().substring(0, 2000),
      unitsGiven: Math.max(1, Math.min(20, Math.round(story.unitsGiven || 1))),
      likes: 0,
      createdAt: now,
    };
    try {
      await setDoc(doc(db, 'stories', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async updateStoryLikes(id: string, likes: number): Promise<void> {
    const path = `stories/${id}`;
    try {
      await updateDoc(doc(db, 'stories', id), {
        likes: Math.max(0, Math.round(likes)),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // ---------------- HOSPITALS & BLOOD BANKS ----------------
  async listHospitals(): Promise<Hospital[]> {
    const path = 'hospitals';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      );
      return snap.docs.map(d => d.data() as Hospital);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createHospital(
    hospital: Omit<Hospital, 'id' | 'addedByUserId' | 'createdAt'>
  ): Promise<Hospital> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('hosp');
    const path = `hospitals/${id}`;
    const payload: Hospital = {
      id,
      addedByUserId: auth.currentUser.uid,
      name: hospital.name.trim().substring(0, 200),
      nameEn: (hospital.nameEn || hospital.name).trim().substring(0, 200),
      type: hospital.type,
      district: (hospital.district || 'ঢাকা').substring(0, 50),
      address: hospital.address.trim().substring(0, 300),
      phone: (hospital.phone || '').trim().substring(0, 50),
      emergencyHotline: hospital.emergencyHotline.trim().substring(0, 50),
      is24x7: Boolean(hospital.is24x7),
      services: (hospital.services || []).slice(0, 15).map(s => s.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'hospitals', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  // ---------------- REPORTS ----------------
  async listReports(): Promise<ReportItem[]> {
    const path = 'reports';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      );
      return snap.docs.map(d => d.data() as ReportItem);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createReport(
    report: Omit<ReportItem, 'id' | 'reporterId' | 'createdAt' | 'status'>
  ): Promise<ReportItem> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('rep');
    const path = `reports/${id}`;
    const payload: ReportItem = {
      id,
      reporterId: auth.currentUser.uid,
      reportedUserId: report.reportedUserId,
      donorName: (report.donorName || '').substring(0, 100),
      reportedByPhone: (report.reportedByPhone || '').substring(0, 30),
      reason: report.reason.trim().substring(0, 200),
      details: (report.details || '').trim().substring(0, 1000),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'reports', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async resolveReport(id: string, status: 'resolved' | 'dismissed'): Promise<void> {
    const path = `reports/${id}`;
    try {
      await updateDoc(doc(db, 'reports', id), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },
};
