// The coach: talks as the user's friend. Uses the AI on Vercel when it is set up, and a built-in coach otherwise.
const CRISIS = /(suicid|kill myself|end my life|want to die|hurt myself|self[- ]?harm|overdose)/i;

export function crisisReply() {
  return 'I’m really glad you told me. Please talk to someone right now: call or text 988 (Suicide & Crisis Lifeline, US). If you’re in danger, call 911. I’m here too.';
}

export async function coachReply(history, ctx) {
  const last = history[history.length - 1];
  if (last && CRISIS.test(last.text)) return { text: crisisReply(), source: 'safety' };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: history.slice(-12).map((m) => ({ role: m.role === 'me' ? 'user' : 'assistant', content: m.text })),
        profile: ctx,
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data && data.reply) return { text: data.reply, source: 'ai' };
    }
  } catch (e) { /* no AI yet: use the built-in coach */ }
  return { text: scripted(last ? last.text : '', ctx), source: 'built-in' };
}

function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }

function scripted(text, ctx) {
  const t = (text || '').toLowerCase();
  const tone = ctx.tone || 'friend';
  const why = ctx.whyLine ? ` Remember: you’re doing this for ${ctx.whyLine}.` : '';
  const seed = text.length + new Date().getMinutes();
  const say = (friend, calm, push) => (tone === 'calm' ? calm : tone === 'push' ? push : friend);

  if (/(plan a break|toughest time)/.test(t)) {
    const when = ctx.toughest ? `around ${ctx.toughest}` : 'at your toughest time';
    return say(
      `Deal. ${when[0].toUpperCase()}${when.slice(1)}, take a 2-minute break: water, a short walk, then breathe with me. Add a reminder in Check-ins so I can nudge you.`,
      `Plan: ${when}, step away for 2 minutes. Water, a short walk, slow breathing. You can add a calendar reminder in Check-ins.`,
      `${when[0].toUpperCase()}${when.slice(1)}: water, walk, breathe. Two minutes. Add the reminder in Check-ins and let’s beat that window.`,
    );
  }
  if (/(crav|urge|(want|need|dying for|could use|gimme) (a |to |one |some )?(smoke|vape|cig|cigarette|puff|nicotine))/.test(t)) {
    return say(
      `Okay, I’ve got you. Let’s breathe for one minute together, then decide.${why}`,
      `A craving usually passes in a few minutes. Try one minute of slow breathing, then check in again.${why}`,
      `Not this one. One minute of breathing, then a glass of water. You can beat it.${why}`,
    );
  }
  if (/(slip|smoked|relapse|messed up|failed|gave in|had (one|a cig|two|a few))/.test(t)) {
    return say(
      'Thanks for telling me. A slip is one step back, not back to the start. What was happening right before?',
      'That’s okay. Log it, then let’s look at what set it off so we can plan for next time.',
      'Logged. One step back, that’s it. What set it off? Let’s make a plan so it doesn’t repeat.',
    );
  }
  if (/(stress|anxious|anxiety|work|exam|deadline|tired|overwhelm)/.test(t)) {
    return say(
      `Stress is your big one, I know. Try 60 seconds of breathing with me, or a quick walk.${why}`,
      'Stress raises cravings. Slow breathing for one minute, then a short walk, can take the edge off.',
      'Stress is a trigger, not a reason. Breathe for one minute, walk for five. Go.',
    );
  }
  if (/(drink|bar|party|club|going out|out tonight|beer|wine)/.test(t)) {
    return say(
      'Nights out are the toughest. Want to set a limit before you go? Sparkling water between drinks helps too.',
      'Drinking makes cravings stronger. Set a limit before you go out, and plan what you’ll do instead.',
      'Set your number now, while it’s easy. Then stick to it. I’ll check in tomorrow morning.',
    );
  }
  if (/(bored|nothing to do|lonely|alone)/.test(t)) {
    return say(
      'Boredom is sneaky. Grab something crunchy or text someone from your circle?',
      'When you’re bored, keep your hands and mouth busy: a crunchy snack, gum, or a short walk.',
      'Bored is not a reason. Move for five minutes or text someone. Your call.',
    );
  }
  if (/(why|motivat|give up|what's the point|whats the point|hard)/.test(t)) {
    return say(
      `It is hard, and you’re still here.${why || ' Think about why you started.'}`,
      `Hard days are normal.${why || ' Your reasons still matter.'}`,
      `Hard is the point. You’re stronger than one craving.${why}`,
    );
  }
  if (/(thank|thanks|good|great|proud|did it|made it)/.test(t)) {
    return pick(['Love that. Proud of you!', 'That’s a real win. Keep it going.', 'Yes! Every win counts.'], seed);
  }
  return say(
    pick(['I’m here. What’s going on right now?', 'Tell me more. When does it usually hit?', 'Got it. Want to try a 1-minute breather?'], seed),
    pick(['I’m listening. What’s happening right now?', 'What usually comes right before a craving for you?'], seed),
    pick(['Talk to me. What’s the plan for the next hour?', 'What’s your next move? Let’s make it a good one.'], seed),
  );
}
