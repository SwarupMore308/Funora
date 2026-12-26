import { activityMetadata, activityParams, activityRoute } from "@/components/activity/activity-page";
export const revalidate = 3600;
export const generateStaticParams = activityParams("social");
export const generateMetadata = activityMetadata("social");
export default activityRoute("social");
