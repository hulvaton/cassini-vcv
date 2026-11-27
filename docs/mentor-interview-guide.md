# Mentor interview guide

> **Partly out of date since the pivot on Fri 27 Nov.** The method still applies. The questions were written for the earlier sea direction; Fingrid questions are in [mentor-notes.md](mentor-notes.md).

We have three goals: **(1) decide the customer** (decisions.md §A), **(2) collect quotes for the pitch**, and **(3) show the jury that the team talks to real users**, since team quality is ⅓ of the score.

Rules of thumb:
- Ask about **past behaviour**, not opinions about our idea. Ask "What happened when…?", not "Would you use…?".
- Take notes word for word. Before quoting anyone, ask whether we can quote them **by role** ("a Fingrid grid engineer told us…").
- Keep each interview to about 15 minutes, and end by asking who else we should talk to.

## Infrastructure owners (Fingrid, and via them Elering, Gasgrid, Cinia)

1. Walk us through 25 Dec 2024 (Estlink 2). When did you first know something was wrong, and from whom?
2. Today, if a ship behaves strangely over Estlink or Fenno-Skan, who notices it, and who calls whom (Fintraffic VTS, Border Guard, you)?
3. Do you use a vessel-monitoring service today (Windward or another)? What does it miss?
4. How many minutes of warning would have changed the outcome? What would you have done with them?
5. What would make you ignore an alert? How many false alarms per week can you tolerate?
6. For the damages claim, what evidence did you need, and what was hard to get?
7. Who owns this risk and this budget: security, asset management or the control room?
7b. Who would actually look at a screen like this? Or should it only push alerts to someone (by SMS, email, or into the control-room system)?
8. Would you share your as-laid cable routes with a vendor? Under what conditions?
9. Compared with a €50–60M repair, what would continuous monitoring be worth to you per year? (Let them say a number first.)
10. Would you try a pilot? Who else should we talk to?

## Authorities (Border Guard, Defence Forces, Traficom, Ministry of the Interior, NESA)

1. Without going into anything sensitive: when a civilian operator worries about a ship over its cable, what should happen, and what actually happens?
2. Would early warnings run by operators help you, or create noise? What format would help?
3. How much do GNSS jamming and spoofing degrade AIS in the Gulf of Finland today?
4. In the hours before or after an incident, where do the gaps between authorities and operators appear?
5. **Is this topic OK under the hackathon's security-sensitivity rule, as long as we use only open data?**

## Industry (Saab, CGI)

1. Do you see this as complementary to or competing with what you sell?
2. When critical-infrastructure operators buy SaaS, what do they require (NIS2, ISO 27001, data residency in the EU)?
3. What would make you partner with a small team on this?

## Record after each chat

| Who (role, org) | Key quote | Pushes us towards option 1 or 2? | Follow-up |
|---|---|---|---|
| | | | |
