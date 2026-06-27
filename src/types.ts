/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string; // stored as btoa(password + salt) for simulation
  role: "user" | "admin";
  registeredAt: string;
  referralCode: string;
}

export interface Investment {
  id: string;
  userId: string;
  plan: "short" | "long" | "reit";
  amount: number;
  duration: number; // in months
  startDate: string; // ISO string
  maturityDate: string; // ISO string
  status: "pending" | "active" | "matured";
  expectedReturns: number;
  confirmedByAdmin: boolean;
  adminNote: string;
}

export interface NotificationItem {
  id: string;
  icon: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: "deposit" | "activation" | "maturity" | "general";
}

export interface EncryptedNote {
  id: string;
  encryptedData: string; // Base64 ciphertext of JSON {title, body}
  iv: string; // Base64 IV
  salt: string; // Base64 Salt used in PBKDF2
  timestamp: string;
}

// Decrypted version for UI rendering
export interface DecryptedNote {
  id: string;
  title: string;
  body: string;
  timestamp: string;
}

export interface KYCData {
  fullname: string;
  pan: string;
  dob: string;
  address: string;
  status: "Not Submitted" | "Pending Review" | "Verified";
}

export interface PlanConfig {
  id: "short" | "long" | "reit";
  name: string;
  durationText: string;
  returnsText: string;
  minMonths: number;
  maxMonths: number;
  rate: number; // e.g. 0.11 for 11%
  icon: string;
  isComingSoon?: boolean;
}
