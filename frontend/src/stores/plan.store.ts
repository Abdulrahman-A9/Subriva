import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlanId, PlanFeature } from '@/lib/plans';
import { planHasFeature, SUBRIVE_PLANS } from '@/lib/plans';

// ─── Contract Types ────────────────────────────────────────────────────────────
export type ContractStatus = 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'CANCELLED' | 'SUSPENDED';

export interface GymContract {
  contractNumber: string;
  planId: PlanId;
  status: ContractStatus;
  billingCycle: 'monthly' | 'yearly';
  startDate: string;
  renewalDate: string;
  nextBillingAmount: number;
  gymName: string;
  gymEmail: string;
  gymPhone: string;
  registrationDate: string;
  trialEndDate?: string;
  cancelledAt?: string;
}

// ─── Default Contract (DEMO = basic plan, trialing) ───────────────────────────
const DEMO_CONTRACT: GymContract = {
  contractNumber: 'SRG-2026-00142',
  planId: 'basic',
  status: 'TRIALING',
  billingCycle: 'monthly',
  startDate: '2026-02-01',
  renewalDate: '2026-04-01',
  nextBillingAmount: 149,
  gymName: 'نادي الفجر للياقة',
  gymEmail: 'info@alfajr-gym.com',
  gymPhone: '+966 50 123 4567',
  registrationDate: '2026-02-01',
  trialEndDate: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10),
};

// ─── Store Interface ───────────────────────────────────────────────────────────
interface PlanStore {
  contract: GymContract;

  /** هل الباقة الحالية تدعم هذه الخاصية؟ */
  hasFeature: (feature: PlanFeature) => boolean;

  /** ترقية الباقة */
  upgradePlan: (planId: PlanId) => void;

  /** تغيير الدورة (شهري / سنوي) */
  setBillingCycle: (cycle: 'monthly' | 'yearly') => void;

  /** إلغاء الاشتراك */
  cancelSubscription: () => void;

  /** تجديد الاشتراك بعد الإلغاء */
  renewSubscription: () => void;

  /** تحديث بيانات النادي */
  updateGymInfo: (info: Partial<Pick<GymContract, 'gymName' | 'gymEmail' | 'gymPhone'>>) => void;

  /** للعروض التجريبية: تغيير الباقة مباشرة */
  setDemoPlan: (planId: PlanId) => void;
}

// ─── Store Creation ────────────────────────────────────────────────────────────
export const usePlanStore = create<PlanStore>()(
  persist(
    (set, get) => ({
      contract: DEMO_CONTRACT,

      hasFeature: (feature) => {
        const { planId, status } = get().contract;
        if (status === 'CANCELLED' || status === 'SUSPENDED') return false;
        return planHasFeature(planId, feature);
      },

      upgradePlan: (planId) =>
        set((state) => ({
          contract: {
            ...state.contract,
            planId,
            status: 'ACTIVE',
            nextBillingAmount:
              planId === 'enterprise'
                ? 0
                : state.contract.billingCycle === 'monthly'
                  ? SUBRIVE_PLANS[planId].priceMonthly
                  : Math.round(SUBRIVE_PLANS[planId].priceYearly / 12),
            renewalDate: new Date(
              Date.now() + (state.contract.billingCycle === 'yearly' ? 365 : 30) * 86400000
            ).toISOString().slice(0, 10),
          },
        })),

      setBillingCycle: (cycle) =>
        set((state) => ({
          contract: {
            ...state.contract,
            billingCycle: cycle,
            nextBillingAmount:
              state.contract.planId === 'enterprise'
                ? 0
                : cycle === 'monthly'
                  ? SUBRIVE_PLANS[state.contract.planId].priceMonthly
                  : Math.round(SUBRIVE_PLANS[state.contract.planId].priceYearly / 12),
          },
        })),

      cancelSubscription: () =>
        set((state) => ({
          contract: {
            ...state.contract,
            status: 'CANCELLED',
            cancelledAt: new Date().toISOString().slice(0, 10),
          },
        })),

      renewSubscription: () =>
        set((state) => ({
          contract: {
            ...state.contract,
            status: 'ACTIVE',
            cancelledAt: undefined,
            renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          },
        })),

      updateGymInfo: (info) =>
        set((state) => ({
          contract: { ...state.contract, ...info },
        })),

      setDemoPlan: (planId) =>
        set((state) => ({
          contract: {
            ...state.contract,
            planId,
            status: 'ACTIVE',
            nextBillingAmount: planId === 'enterprise' ? 0 : SUBRIVE_PLANS[planId].priceMonthly,
          },
        })),
    }),
    { name: 'subrive-plan-store', version: 1 }
  )
);
