import { z } from "zod";
import { creditRatesInput } from "@/lib/credit-pricing";
import { avatarOptions } from "@/lib/identity";
import { settingInput } from "@/server/site-settings";
import { advanceTraining, trainingInput } from "@/server/training";
import { consumeAccountToken, register, registrationInput, requestAccountEmail, tokenInput } from "@/server/accounts";
import { adjustWallet, adjustmentInput, changeUserStatus, closeTicket, saveCreditRates, saveSetting } from "@/server/admin";
import { requireAgent } from "@/server/authorization";
import { saveCookieChoice } from "@/server/cookie-consent";
import { database } from "@/server/db";
import { AppError, failure, isDuplicate } from "@/server/errors";
import { demoAnswer, guestAnswerInput, resetDemo, startDemo, trackVisit, tutorialAnswer } from "@/server/guest";
import { beginReplay, missionInput, saveMission, saveNotes, submitMissionAnswer, unlockMission } from "@/server/missions";
import { AgentProfile, PaymentOrder, SupportTicket } from "@/server/models";
import { reconcilePayment } from "@/server/payments";
import { checkOrigin, codenameInput, emailInput, limit, objectIdInput, passwordInput, readJson, slugInput, trustedIp } from "@/server/security";

const missionKey = z.object({ slug: slugInput });

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  try {
    checkOrigin(request.headers);
    const { action } = await params;
    const ip = trustedIp(request.headers) || "unknown";
    const anonymous = ["cookie-preferences", "visit", "demo-start", "demo-answer", "demo-reset", "tutorial-answer", "training-step"].includes(action);
    await limit(`action-${action}`, ip, anonymous ? 120 : 70, 300, !anonymous);
    const body = await readJson(request);

    switch (action) {
      case "cookie-preferences": {
        const { choice } = z.object({ choice: z.enum(["essential", "analytics"]) }).parse(body);
        await saveCookieChoice(choice);
        break;
      }
      case "visit":
        await trackVisit();
        break;
      case "demo-start":
        await startDemo();
        break;
      case "demo-answer": {
        const input = guestAnswerInput.parse(body);
        return Response.json(await demoAnswer(input.index, input.answer));
      }
      case "demo-reset":
        return Response.json(await resetDemo());
      case "tutorial-answer": {
        const { answer } = guestAnswerInput.pick({ answer: true }).parse(body);
        return Response.json(tutorialAnswer(answer));
      }
      case "training-step": return Response.json(await advanceTraining(trainingInput.parse(body)));
      case "signup": {
        await limit("signup", ip, 10, 900);
        await register(registrationInput.parse(body));
        return Response.json({ message: "If this address is new, your account is ready to sign in. Check your email for a verification link." });
      }
      case "forgot-password":
      case "resend-verification": {
        const { email } = z.object({ email: emailInput }).parse(body);
        await requestAccountEmail(email, action === "forgot-password" ? "reset" : "verify");
        return Response.json({ message: "If the account is eligible, an email is on its way." });
      }
      case "verify-email":
      case "reset-password": {
        const schema = z.object({ token: tokenInput });
        if (action === "reset-password") {
          const { token, password } = schema.extend({ password: passwordInput }).parse(body);
          await consumeAccountToken(token, "reset", password);
          return Response.json({ message: "Password reset. Sign in with your new password." });
        }
        await consumeAccountToken(schema.parse(body).token, "verify");
        return Response.json({ message: "Your email is verified." });
      }
      case "contact": {
        const input = z.object({ email: emailInput, subject: z.string().trim().min(4).max(120), message: z.string().trim().min(12).max(3000) }).parse(body);
        await limit("support", ip, 8, 3600);
        await database();
        await SupportTicket.create(input);
        return Response.json({ message: "Your support request has been received." });
      }
      case "profile": {
        const user = await requireAgent();
        const profile = z.object({ codename: codenameInput, avatar: z.enum(avatarOptions).optional() }).parse(body);
        await AgentProfile.updateOne({ userId: user._id }, { $set: profile });
        return Response.json({ message: "Agent profile saved." });
      }
      case "preferences": {
        const user = await requireAgent();
        const preferences = z.object({ sound: z.boolean(), reducedMotion: z.boolean() }).parse(body);
        await AgentProfile.updateOne({ userId: user._id }, { $set: preferences });
        return Response.json({ message: "Preferences saved." });
      }
      case "tour-preference": {
        const user = await requireAgent();
        const { preference } = z.object({ preference: z.enum(["completed", "skipped"]) }).parse(body);
        await AgentProfile.updateOne({ userId: user._id }, { $set: { tourPreference: preference } });
        break;
      }
      case "unlock": {
        const user = await requireAgent();
        await unlockMission(user._id, missionKey.parse(body).slug);
        break;
      }
      case "mission-answer": {
        const user = await requireAgent();
        const { slug, index, answer, replay } = missionKey.extend(guestAnswerInput.shape).extend({ replay: z.boolean().optional() }).parse(body);
        await limit("mission-answer", String(user._id), 35, 60);
        return Response.json(await submitMissionAnswer(user._id, slug, index, answer, replay));
      }
      case "mission-replay": {
        const user = await requireAgent();
        const { slug } = missionKey.parse(body);
        return Response.json({ state: await beginReplay(user._id, slug) });
      }
      case "mission-notes": {
        const user = await requireAgent();
        const { slug, notes } = missionKey.extend({ notes: z.string().max(5000) }).parse(body);
        await saveNotes(user._id, slug, notes);
        break;
      }
      case "admin-mission": {
        const admin = await requireAgent(true);
        const { id, ...mission } = missionInput.extend({ id: objectIdInput.optional() }).parse(body);
        return Response.json({ id: await saveMission(mission, admin._id, id), message: "Mission version saved." });
      }
      case "admin-credit-rates": {
        const admin = await requireAgent(true);
        await saveCreditRates(admin._id, creditRatesInput.parse(body));
        break;
      }
      case "admin-user": {
        const admin = await requireAgent(true);
        const { id, disabled } = z.object({ id: objectIdInput, disabled: z.boolean() }).parse(body);
        await changeUserStatus(admin._id, id, disabled);
        break;
      }
      case "admin-wallet": {
        const admin = await requireAgent(true);
        await adjustWallet(admin._id, adjustmentInput.parse(body));
        break;
      }
      case "admin-settings": {
        const admin = await requireAgent(true);
        await saveSetting(admin._id, settingInput.parse(body));
        break;
      }
      case "admin-support": {
        const admin = await requireAgent(true);
        const { id } = z.object({ id: objectIdInput }).parse(body);
        await closeTicket(admin._id, id);
        break;
      }
      case "admin-reconcile": {
        await requireAgent(true);
        const { id } = z.object({ id: objectIdInput }).parse(body);
        const order = await PaymentOrder.findById(id);
        if (!order) throw new AppError("Payment order could not be found.", 404);
        await reconcilePayment(order);
        break;
      }
      default:
        throw new AppError("Action could not be found.", 404);
    }
    return Response.json({ ok: true });
  } catch (error) {
    return failure(isDuplicate(error) ? new AppError("This reference or name already exists.", 409) : error);
  }
}
