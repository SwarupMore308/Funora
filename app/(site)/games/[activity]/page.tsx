import { activityMetadata, activityParams, activityRoute } from "@/components/activity/activity-page";
export const revalidate = 3600;
export const generateStaticParams = activityParams("games");
export const generateMetadata = activityMetadata("games");
export default activityRoute("games");
