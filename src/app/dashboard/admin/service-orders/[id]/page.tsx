import ServiceOrderDetails from "@/features/procurement/components/service-order/[id]";

export async function generateStaticParams() {
  return [];
}

export default function ServiceOrderDetailsPage() {
  return <ServiceOrderDetails />;
}
