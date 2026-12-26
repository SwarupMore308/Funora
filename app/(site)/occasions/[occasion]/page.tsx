import { celebrationMetadata, celebrationParams, celebrationRoute } from "@/components/activity/celebration-page";
export const revalidate = 3600;
export const generateStaticParams = celebrationParams("occasions");
export const generateMetadata = celebrationMetadata();
export default celebrationRoute("occasions");
