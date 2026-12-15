import mongoose from "mongoose";
import { creditPackages, demoMission, missionCatalog, ranks } from "@/lib/catalog";
import { database } from "@/server/db";
import { AppError, assert, databaseSetupIssue } from "@/server/errors";
import { demoStages, premiumStages } from "@/server/mission-content";
import { createVersion } from "@/server/missions";
import { Achievement, AgentProfile, CreditPackage, Mission, MissionStage, MissionVersion, models, SiteSetting, User, Wallet, audit } from "@/server/models";
import { emailInput, hashPassword, passwordInput } from "@/server/security";

async function checkDeployment() {
  mongoose.set("autoCreate", false);
  mongoose.set("autoIndex", false);
  const db = await database();
  const topology = await db.connection.getClient().db(db.connection.name).admin().command({ hello: 1 });
  const transactions = Boolean(topology.setName || topology.msg === "isdbgrid");
  const missions = await Mission.find({ slug: { $in: missionCatalog.map(mission => mission.slug) } })
    .select("slug status activeVersion").lean();
  const saved = new Map(missions.map(mission => [mission.slug, mission]));

  console.info(`MongoDB connected to database ${db.connection.name}.`);
  console.info(`Transaction-capable deployment: ${transactions ? "yes" : "no"}.`);
  console.info(`Published starter missions: ${missions.filter(mission => mission.status === "published").length}/${missionCatalog.length}.`);
  for (const { slug } of missionCatalog) {
    const mission = saved.get(slug);
    if (!mission) console.info(`Missing mission: ${slug}`);
    else if (mission.status !== "published") console.info(`${mission.status} mission: ${slug}`);
    else if (!mission.activeVersion) console.info(`Missing playable version: ${slug}`);
  }
  await hashPassword("mission-noir-deployment-check");
  console.info("Password hashing passed.");
  assert(transactions, 503, "Use a MongoDB replica set or sharded cluster for account and wallet transactions.");
}

async function main() {
  if (process.argv.includes("--check")) {
    await checkDeployment();
    return;
  }

  const db = await database();
  await Promise.all(models.map(model => model.init()));
  for (const details of [demoMission, ...missionCatalog]) {
    await db.connection.transaction(async session => {
      let mission = await Mission.findOne({ slug: details.slug }).session(session);
      if (!mission) mission = await new Mission(details).save({ session });
      if (!mission.activeVersion) {
        const latest = await MissionVersion.findOne({ missionId: mission._id }).sort({ revision: -1 }).session(session);
        const savedStageCount = latest ? await MissionStage.countDocuments({ versionId: latest._id }).session(session) : 0;
        const stages = details.credits ? premiumStages[details.slug] : demoStages;
        mission.activeVersion = latest && savedStageCount > 0 ? latest._id : await createVersion(mission._id, mission, stages, session);
        mission.stageCount = savedStageCount || stages.length;
        await mission.save({ session });
      }
      if (mission.credits && mission.activeVersion) {
        const key = `mission:${mission.activeVersion}`;
        await Achievement.updateOne({ key }, { $setOnInsert: { title: mission.badge, missionId: mission._id } }, { upsert: true, session });
      }
    });
  }
  for (const [key, value] of [["brandSubtitle", "Secret Mission Club"], ["rankLevels", JSON.stringify(ranks)]]) {
    await SiteSetting.updateOne({ key }, { $setOnInsert: { value } }, { upsert: true });
  }
  for (const entry of creditPackages) {
    await CreditPackage.updateOne({ slug: entry.slug, currency: entry.currency }, { $setOnInsert: entry }, { upsert: true });
  }

  if (!process.argv.includes("--catalog-only") && (process.env.ADMIN_EMAIL || process.env.ADMIN_PASSWORD)) {
    const email = emailInput.parse(process.env.ADMIN_EMAIL);
    const account = await User.findOne({ email }).select("role").lean();
    assert(!account || account.role === "ADMIN", 409, "Administrator email already belongs to a user. Choose a different email.");
    if (account) {
      console.info("Existing administrator preserved. Mission Noir seed complete.");
      return;
    }
    const passwordHash = await hashPassword(passwordInput.parse(process.env.ADMIN_PASSWORD));
    await db.connection.transaction(async session => {
      const existing = await User.findOne({ email }).session(session);
      assert(!existing || existing.role === "ADMIN", 409, "Administrator email already belongs to a user. Choose a different email.");
      if (existing) return;
      const user = await new User({ email, passwordHash, role: "ADMIN", emailVerified: new Date() }).save({ session });
      await new AgentProfile({ userId: user._id, codename: "Control" }).save({ session });
      await new Wallet({ userId: user._id }).save({ session });
      await audit("admin.provisioned", user.id, "Administrator provisioned by the database seed command.", undefined, session);
    });
  }
  console.info("Mission Noir seed complete.");
}

main().catch(error => {
  const issue = databaseSetupIssue(error) ?? (error instanceof AppError
    ? error.message
    : error instanceof Error ? error.name + ("code" in error ? ` (${error.code})` : "") : "Unknown error.");
  console.error("Mission Noir setup failed.", issue);
  process.exitCode = 1;
})
  .finally(() => mongoose.disconnect());
