import { activityMetadata, activityParams, activityRoute } from "@/components/activity/activity-page";
export const revalidate = 3600;
export const generateStaticParams = activityParams("quizzes");
export const generateMetadata = activityMetadata("quizzes");
export default activityRoute("quizzes");
