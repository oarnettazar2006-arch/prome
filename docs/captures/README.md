# Prome in three screens

**[Open the live app](https://prome-plum.vercel.app)** (no login) · [Slides (PDF)](../../deck/deck-prome-en.pdf) · [Back to the README](../../README.md)

The screens are real: they were captured on the live app on 19 December 2026. The Mac, the iPhone and its status bar are a mock-up, rendered in 3D. Brévane is a fictional company.

## 1. A customer calls, and a person decides who to send

![A MacBook showing Prome's call screen: the job sheet is filled in, and three technicians are compared. Next to it, an iPhone showing the question to ask a customer who forgot to give the city.](1-call.jpg)

**On the Mac.** A crêperie's ice machine has stopped. Prome fills in the job sheet while the customer speaks. It sees that the drain pump was already changed three times in under six months. Then it compares three technicians, with a reason for each. A person clicks.

**On the iPhone.** Another customer forgets to give the city, and several customers have the same name. Prome does not guess. It gives the question to ask.

Everything here is computed on each call. The screen also says who read the call: our Mac, Claude, or simple rules. On this capture, simple rules did.

**Try it:** [prome-plum.vercel.app/appel](https://prome-plum.vercel.app/appel), then play the example call · [Plain screenshot](1-call-screen.jpg)

## 2. Prome learns, and shows what it rejected

![A MacBook showing Prome's night log: two rules kept out of six, and the gain of the lesson it found by itself.](2-learned.jpg)

Prome learns on the first year of repairs and takes its exam on the second, which it has never seen. The part that was fitted is among its three likely parts 57% of the time, and 71% with the lesson it found by itself. Of six rules tested, two were kept.

**Try it:** [prome-plum.vercel.app/journal](https://prome-plum.vercel.app/journal) · [Plain screenshot](2-learned-screen.jpg)

## 3. Management sees where the money goes

![A MacBook showing the management screen: a decision to buy about 10,000 euros of parts, and 806,596 euros of losses found.](3-management.jpg)

€806,596 a year leaks out of Brévane, at its own prices. That is the size of the problem, not what Prome earns. This total is counted live from Brévane's files.

The purchase on the left is a saved copy of the engine's answer, so the screen says "Simulated data". The 300 return visits avoided are an estimate, simulated on the past.

**Try it:** [prome-plum.vercel.app/direction](https://prome-plum.vercel.app/direction) · [Plain screenshot](3-management-screen.jpg)
