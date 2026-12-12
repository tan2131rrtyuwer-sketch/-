import { BloodGroup } from '../types';

export interface BloodCompatibility {
  canGiveTo: BloodGroup[];
  canReceiveFrom: BloodGroup[];
  descriptionBn: string;
}

export const BLOOD_COMPATIBILITY: Record<BloodGroup, BloodCompatibility> = {
  'A+': {
    canGiveTo: ['A+', 'AB+'],
    canReceiveFrom: ['A+', 'A-', 'O+', 'O-'],
    descriptionBn: 'A+ রক্তদাতা A+ এবং AB+ কে রক্ত দিতে পারেন। নিতে পারেন A+, A-, O+, O- থেকে।',
  },
  'A-': {
    canGiveTo: ['A+', 'A-', 'AB+', 'AB-'],
    canReceiveFrom: ['A-', 'O-'],
    descriptionBn: 'A- রক্তদাতা A+, A-, AB+, AB- কে রক্ত দিতে পারেন। নিতে পারেন শুধুমাত্র A- এবং O- থেকে।',
  },
  'B+': {
    canGiveTo: ['B+', 'AB+'],
    canReceiveFrom: ['B+', 'B-', 'O+', 'O-'],
    descriptionBn: 'B+ রক্তদাতা B+ এবং AB+ কে রক্ত দিতে পারেন। নিতে পারেন B+, B-, O+, O- থেকে।',
  },
  'B-': {
    canGiveTo: ['B+', 'B-', 'AB+', 'AB-'],
    canReceiveFrom: ['B-', 'O-'],
    descriptionBn: 'B- রক্তদাতা B+, B-, AB+, AB- কে রক্ত দিতে পারেন। নিতে পারেন শুধুমাত্র B- এবং O- থেকে।',
  },
  'AB+': {
    canGiveTo: ['AB+'],
    canReceiveFrom: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    descriptionBn: 'AB+ সর্বজনীন গ্রহীতা (Universal Recipient)। সব রক্তের গ্রুপ থেকে নিতে পারেন, দিতে পারেন কেবল AB+ কে।',
  },
  'AB-': {
    canGiveTo: ['AB+', 'AB-'],
    canReceiveFrom: ['AB-', 'A-', 'B-', 'O-'],
    descriptionBn: 'AB- রক্তদাতা AB+ এবং AB- কে দিতে পারেন। নিতে পারেন সব নেগেটিভ গ্রুপ থেকে।',
  },
  'O+': {
    canGiveTo: ['O+', 'A+', 'B+', 'AB+'],
    canReceiveFrom: ['O+', 'O-'],
    descriptionBn: 'O+ সব পজিটিভ গ্রুপকে রক্ত দিতে পারেন। গ্রহণ করতে পারেন কেবল O+ ও O- থেকে।',
  },
  'O-': {
    canGiveTo: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    canReceiveFrom: ['O-'],
    descriptionBn: 'O- সর্বজনীন দাতা (Universal Donor)। যেকোনো রোগীকে জরুরি মুহূর্তে রক্ত দিতে পারেন।',
  },
};
