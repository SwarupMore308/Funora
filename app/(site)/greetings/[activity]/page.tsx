import { activityMetadata, activityParams, activityRoute } from "@/components/activity/activity-page";
export const revalidate = 3600;
export const generateStaticParams = activityParams("greetings");
export const generateMetadata = activityMetadata("greetings");
export default activityRoute("greetings");
