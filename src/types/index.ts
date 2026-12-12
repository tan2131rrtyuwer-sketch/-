export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type DonorBadge = 'platinum' | 'gold' | 'silver' | 'bronze';

export interface Donor {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  bloodGroup: BloodGroup;
  division: string;
  district: string;
  upazila: string;
  address?: string;
  lastDonationDate: string; // YYYY-MM-DD
  isAvailable: boolean; // willing to donate now
  isVerified: boolean;
  avatarUrl?: string;
  totalDonations: number;
  badge: DonorBadge;
  joinedDate: string;
  bio?: string;
  gender?: 'male' | 'female' | 'other';
  age?: number;
  reportCount: number;
  isBlocked?: boolean;
}

export type UrgencyLevel = 'critical_today' | 'within_24h' | 'normal';

export interface BloodRequest {
  id: string;
  patientName: string;
  bloodGroup: BloodGroup;
  bagsNeeded: number;
  hospitalName: string;
  hospitalAddress: string;
  district: string;
  upazila: string;
  urgency: UrgencyLevel;
  contactPhone: string;
  altPhone?: string;
  reason: string;
  createdAt: string;
  updatedAt?: string;
  status: 'open' | 'fulfilled' | 'cancelled';
  postedByUserId: string;
  postedByName: string;
  isVerified: boolean;
}

export interface RequestComment {
  id: string;
  authorId: string;
  name: string;
  text: string;
  createdAt: string;
}

export interface DonationRecord {
  id: string;
  donorId: string;
  date: string;
  hospital: string;
  recipientName: string;
  units: number;
  notes?: string;
  createdAt?: string;
}

export interface Hospital {
  id: string;
  addedByUserId: string;
  name: string;
  nameEn: string;
  type: 'hospital' | 'blood_bank' | 'red_crescent' | 'quantum';
  district: string;
  address: string;
  phone?: string;
  emergencyHotline: string;
  is24x7: boolean;
  services: string[];
  createdAt?: string;
}

export interface SuccessStory {
  id: string;
  authorId: string;
  patientName: string;
  donorName: string;
  bloodGroup: BloodGroup;
  hospital: string;
  district: string;
  date: string;
  storyText: string;
  unitsGiven: number;
  likes: number;
  createdAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'urgent_request' | 'reminder' | 'system' | 'badge';
  linkTarget?: string;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reportedUserId: string;
  donorId?: string;
  donorName: string;
  reportedByPhone: string;
  reason: string;
  details: string;
  createdAt: string;
  status: 'pending' | 'resolved' | 'dismissed';
}

export interface SiteFeatureFlags {
  registration: boolean;
  requests: boolean;
  chat: boolean;
  hospitals: boolean;
  stories: boolean;
}

export interface SiteSettings {
  siteNameBn: string;
  siteNameEn: string;
  taglineBn: string;
  taglineEn: string;
  heroBadgeBn: string;
  heroTitleBn: string;
  heroTitleEn: string;
  heroSubtitleBn: string;
  heroSubtitleEn: string;
  announcementEnabled: boolean;
  announcementTextBn: string;
  announcementTextEn: string;
  announcementType: 'info' | 'warning' | 'urgent';
  maintenanceMode: boolean;
  maintenanceMessageBn: string;
  features: SiteFeatureFlags;
  footerAboutBn: string;
  footerAboutEn: string;
  footerEthicsBn: string;
  footerEthicsEn: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface AdminEntry {
  uid: string;
  email: string;
  name: string;
  addedBy: string;
  createdAt: string;
}

export type DonationApplicationType = 'voluntary_pledge' | 'request_response';
export type PreferredTimeSlot = 'morning' | 'afternoon' | 'evening' | 'anytime';
export type DonationApplicationStatus = 'submitted' | 'approved' | 'completed' | 'cancelled';

export interface DonationApplication {
  id: string;
  donorUserId: string;
  donorName: string;
  bloodGroup: BloodGroup;
  contactPhone: string;
  age: number;
  weightKg: number;
  division?: string;
  district: string;
  upazila?: string;
  donationType: DonationApplicationType;
  targetRequestId?: string;
  targetRequestOwnerId?: string;
  targetPatientName?: string;
  preferredDate: string;
  preferredTimeSlot: PreferredTimeSlot;
  preferredHospital?: string;
  healthConfirmed: boolean;
  voluntaryConsent: boolean;
  notes?: string;
  status: DonationApplicationStatus;
  createdAt: string;
  updatedAt: string;
}
