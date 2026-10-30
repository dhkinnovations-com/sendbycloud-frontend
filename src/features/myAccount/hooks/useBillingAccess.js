import { useUserStorageQuery } from "../../auth/api/auth";
import { useGetSubscriptionQuery } from "../../pricing/api/paymentApi";

/** Team joiners without their own paid plan should not see billing at all. */
export function useBillingAccess() {
  const { data: storageData, isLoading: storageLoading } = useUserStorageQuery();
  const { data: subData, isLoading: subLoading } = useGetSubscriptionQuery();

  const personalSub = subData?.personalSubscription;
  const isTeamMember =
    Boolean(storageData?.isTeamMember) || Boolean(subData?.subscription?.isTeamMember);
  const teamOnlyNoBilling = isTeamMember && !personalSub;
  const canAccessBilling = !teamOnlyNoBilling;

  return {
    canAccessBilling,
    teamOnlyNoBilling,
    personalSub,
    isTeamMember,
    isLoading: storageLoading || subLoading,
  };
}
