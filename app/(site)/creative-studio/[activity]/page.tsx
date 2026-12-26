import { activityMetadata, activityParams, activityRoute } from "@/components/activity/activity-page";
export const revalidate = 3600;
export const generateStaticParams = activityParams("creative-studio");
export const generateMetadata = activityMetadata("creative-studio");
export default activityRoute("creative-studio");
