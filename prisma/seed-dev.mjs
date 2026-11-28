// Local development data only. It refuses to run against a non-local database.
//   SEED_PASSWORD=<at least 8 characters> node --env-file=.env --env-file=.env.local prisma/seed-dev.mjs
// Then sign in as demo_student or other_student with SEED_PASSWORD.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const DEV_PASSWORD = process.env.SEED_PASSWORD;
if (!DEV_PASSWORD || DEV_PASSWORD.length < 8) {
  console.error("Set SEED_PASSWORD (8+ characters) to the password for the seeded accounts.");
  process.exit(1);
}
const host = new URL(process.env.DATABASE_URL ?? "").hostname;
if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
  console.error(`Refusing to seed ${host}: this script only writes to a local database.`);
  process.exit(1);
}
const prisma = new PrismaClient();
const password = await bcrypt.hash(DEV_PASSWORD, 12);

const upsertUser = (email, user_handle, bio) =>
  prisma.user.upsert({ where: { email }, update: { password }, create: { email, user_handle, password, bio, year: "2022" } });
const demo = await upsertUser("bt22cse001@iiitn.ac.in", "demo_student", "Local test account");
const other = await upsertUser("bt22cse002@iiitn.ac.in", "other_student", "Second local account");

const upsertCommunity = (slug, name, isPublic, members) => prisma.community.upsert({
  where: { slug }, update: {},
  create: { slug, name, isPublic, creatorId: other.id, memberCount: members.length,
    members: { create: members.map(userId => ({ userId })) } },
});
const photo = await upsertCommunity("photo-club", "Photo Club", true, [other.id]);
const chess = await upsertCommunity("chess-circle", "Chess Circle", false, [other.id, demo.id]);

if (await prisma.post.count() === 0) {
  const posts = [
    [other, null, "Library is open till midnight this week #exams #library"],
    [demo, null, "Anyone up for a #hackathon team? #coding"],
    [other, photo, "Sunset from the hostel roof #photography #campus"],
    [other, chess, "Blitz tournament on Friday, members only #chess #tournament"],
    [demo, chess, "Practising openings tonight #chess"],
    [other, null, "Mess food review: paneer day #campus #food"],
    [demo, null, "Notes for DBMS mid-sem are up #exams #dbms"],
  ];
  for (const [author, community, content] of posts) {
    const names = [...new Set(content.match(/#(\w+)/g).map(tag => tag.slice(1).toLowerCase()))];
    await prisma.post.create({ data: {
      content, authorId: author.id, communityId: community?.id ?? null, mediaURL: [], mediaType: [],
      hashtags: { create: names.map(name => ({ hashtag: { connectOrCreate: { where: { name }, create: { name } } } })) },
    } });
  }
}
console.log("Seeded", await prisma.user.count(), "users and", await prisma.post.count(), "posts");
await prisma.$disconnect();
