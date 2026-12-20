import { PageLayout } from "@/app/components/page-layout";
import { Guide } from "@/features/installation/components/guide";

export function InstallationRoute() {
  return (
    <PageLayout activePage="install">
      <div className="wrap">
        <Guide />
      </div>
    </PageLayout>
  );
}
