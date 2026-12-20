import type { ReactNode } from "react";
import { Footer } from "@/components/footer/footer";
import { Header } from "@/components/header/header";

type PageLayoutProps = {
  children: ReactNode;
  activePage?: "home" | "install";
};

export function PageLayout({ children, activePage }: PageLayoutProps) {
  return (
    <>
      <div id="top" aria-hidden="true" />
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Header activePage={activePage} />
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}
