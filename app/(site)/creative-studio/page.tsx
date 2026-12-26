import { categoryMetadata, categoryRoute } from "@/components/activity/category-page";
export const revalidate = 3600;
export const generateMetadata = categoryMetadata("creative-studio");
export default categoryRoute("creative-studio");
