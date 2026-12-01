import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { UserAvatar } from "@/components/ui/avatar";
import FeedView from "@/components/feed/FeedView";

export default async function Page({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const session = await getServerSession();
  if (!session.success) redirect(`/signin?next=${encodeURIComponent(`/u/${handle}`)}`);
  // Deliberately exclude email, year, password and all other private account fields.
  const user = await prisma.user.findUnique({ where: { user_handle: handle }, select: { id: true, user_handle: true, bio: true, avatar: true, createdAt: true, _count: { select: { posts: { where: { OR: [{ hiddenFromProfile: false }, { authorId: session.userId }] } } } } } });
  if (!user) notFound();
  const own = session.userId === user.id;
  const posts = user._count.posts;
  const joined = user.createdAt.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

  const hero = (
    <header className="nb-card profile-hero" data-tone="lavender">
      <div className="profile-banner" />
      <div className="profile-body">
        <div className="flex items-end justify-between gap-3">
          <UserAvatar handle={user.user_handle} src={user.avatar} size="lg" className="profile-avatar" />
          {own && <Button asChild variant="secondary" size="sm"><Link href="/settings">Edit profile</Link></Button>}
        </div>
        <h1 className="profile-name">u/{user.user_handle}</h1>
        {user.bio && <p className="mt-2 whitespace-pre-wrap">{user.bio}</p>}
        <p className="nb-pill mt-3 normal-case tracking-normal">Joined {joined} · {posts} {posts === 1 ? "post" : "posts"}</p>
      </div>
    </header>
  );

  return <FeedView tag={null} author={handle} showComposer={own} header={hero} />;
}
