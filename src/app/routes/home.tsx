import { PageLayout } from "@/app/components/page-layout";
import { HomePage } from "@/features/home/components/home-page";

export function HomeRoute() {
  return (
    <PageLayout activePage="home">
      <HomePage />
    </PageLayout>
  );
}
