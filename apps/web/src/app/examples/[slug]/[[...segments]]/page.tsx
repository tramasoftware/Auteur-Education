import { redirect } from "next/navigation";

type ExampleRedirectProps = {
  params: Promise<{ slug: string; segments?: string[] }>;
};

export default async function ExampleRedirectPage({ params }: ExampleRedirectProps) {
  const { slug, segments = [] } = await params;
  const suffix = segments.length > 0 ? `/${segments.join("/")}` : "";
  redirect(`/samples/${slug}${suffix}`);
}
