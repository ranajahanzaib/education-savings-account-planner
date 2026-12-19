import Wallet from "../../wallet";
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    "onboarding",
    "planner",
    "expenses",
    "expense-checker",
    "funding",
    "checklists",
    "rules",
    "reports",
    "settings",
  ].map((section) => ({ section }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return <Wallet section={(await params).section} />;
}
