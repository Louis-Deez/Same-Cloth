/**
 * @component - Standalone group page. This page shows a single group based on the id in the URL
 * (/groups/<group id>).
 */

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex min-h-screen w-full flex-col gap-y-6 p-4 lg:px-8">
      <h2>Group</h2>
      <p>Group id: {id}</p>
    </div>
  );
}
