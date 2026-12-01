import { CommunityMark } from "@/components/communities/CommunityMark";
import { EmptyState } from "@/components/EmptyState";
import { toneFor } from "@/lib/avatar";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import FeedView from "@/components/feed/FeedView";
import JoinButton from "@/components/communities/JoinButton";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getServerSession();
  if (!session.success) redirect(`/signin?next=${encodeURIComponent(`/c/${slug}`)}`);
  const community = await prisma.community.findUnique({ where: { slug }, select: { name: true, description: true, memberCount: true, isPublic: true, members: { where: { userId: session.userId }, select: { userId: true } } } });
  if (!community) notFound();

  const hero = (
    <header className="nb-card profile-hero" data-tone={toneFor(slug)}>
      <div className="profile-banner" />
      <div className="profile-body">
        <div className="flex items-end justify-between gap-3">
          <CommunityMark slug={slug} name={community.name} className="profile-avatar h-16 w-16" />
          <JoinButton slug={slug} isMember={!!community.members.length} />
        </div>
        <h1 className="profile-name">c/{community.name}</h1>
        {community.description && <p className="mt-2 whitespace-pre-wrap break-words text-[var(--ink-muted)]">{community.description}</p>}
        <p className="nb-pill mt-3 normal-case tracking-normal">{community.memberCount} members · {community.isPublic ? "Campus-visible" : "Members only"}</p>
      </div>
    </header>
  );

  if (!community.isPublic && !community.members.length) return <div className="page-stack">{hero}<EmptyState tone="peach" doodle="Lock" title="Join to see what’s inside." /></div>;
  return <FeedView tag={null} community={slug} header={hero} />;
}
