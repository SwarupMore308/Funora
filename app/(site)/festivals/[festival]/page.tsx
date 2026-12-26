import { celebrationMetadata, celebrationParams, celebrationRoute } from "@/components/activity/celebration-page";
export const revalidate = 3600;
export const generateStaticParams = celebrationParams("festivals");
export const generateMetadata = celebrationMetadata();
export default celebrationRoute("festivals");
