import type { Metadata } from "next";

import { Pager } from "@/components/admin/pager";
import { PageHeader, TableWrap, td, th } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { getSubscriberPage } from "@/lib/queries/admin";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscribers" };

export default async function AdminSubscribersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).page;
  const parsed = Number.parseInt(Array.isArray(raw) ? (raw[0] ?? "1") : (raw ?? "1"), 10);
  const page = Number.isFinite(parsed) && parsed >= 1 ? Math.min(parsed, 1000) : 1;
  const { subscribers, total, pageCount } = await getSubscriberPage(page);

  return (
    <>
      <PageHeader
        title="Subscribers"
        description={`${total} ${total === 1 ? "person" : "people"} signed up through the footer form.`}
        actions={
          total > 0 && (
            <Button asChild variant="outline">
              {/* A plain link: the response is a file download, not a page. */}
              <a href="/admin/subscribers/export" download>
                Download CSV
              </a>
            </Button>
          )
        }
      />
      {subscribers.length === 0 ? (
        <p className="border border-candle-border px-5 py-14 text-center text-candle-muted">No subscribers yet.</p>
      ) : (
        <TableWrap>
          <table className="w-full min-w-[28rem] border-collapse">
            <thead>
              <tr>
                <th className={th}>Email</th>
                <th className={th}>Source</th>
                <th className={th}>Signed up</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((subscriber) => (
                <tr key={subscriber.id}>
                  <td className={td}>{subscriber.email}</td>
                  <td className={td}>{subscriber.source ?? "—"}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(subscriber.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <Pager page={page} pageCount={pageCount} hrefFor={(target) => `/admin/subscribers?page=${target}`} />
    </>
  );
}
