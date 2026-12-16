# Proposed RED FITNESS brand voice

Use this direction for review with Marketing and Commercial. It is a working guide for sales, service and editorial copy.

## Tone and personality

| Trait | How it reads |
| --- | --- |
| Modern and confident | Name the service, show what happens and give a direct next step. |
| Friendly and respectful | Address the reader as “Anda” when needed. Use short instructions with a natural cadence. |
| Motivating and practical | Help someone choose a class, get to the club or prepare for their first session. |
| Specific and commercially relevant | Explain which club, what access or session is being discussed, and who can answer the next question. |

Default to natural Indonesian for local acquisition and WhatsApp handoffs where the whole interaction can be localized. Keep clear English in coherent English sections and preserve product names where customers recognize them. Use “membership gym” or “keanggotaan gym” consistently within a surface. Define unfamiliar plan terms where necessary. Use “personal trainer” for the person and “Personal Training” for the service. Adopt Indonesian date and clock conventions in Indonesian UI. Use “06.00–22.00” and “60 menit” for operating hours and duration. For prices, use “Rp195.000 per bulan” only if Commercial verifies the amount, billing details and eligibility.

| Prefer | Use with care |
| --- | --- |
| RED FITNESS, RED Seitai, Pilates Performer, Reformer Pilates, WhatsApp | Variants such as Red Fitness, Red Seitai Therapy and Whatsapp. Check official service naming before changing a registered term. |
| klub, jadwal kelas, pilihan membership, sesi pertama, asesmen awal | “Unlimited,” “complimentary,” “free,” “starting from” and “premium.” Verify terms and scope first. Use an equivalent Indonesian qualifier where the interaction is Indonesian. |
| Pilih klub, lihat jadwal, tanya biaya dan akses, konfirmasi dengan klub | “Level up,” “crush your goals,” “full fitness journey,” “training like a star,” “world-class,” “elite,” “holistic,” “swag” and generic celebrity language. Flag for editor review. |
| Nama depan, email, nomor telepon, klub pilihan | Repeated punctuation, “no strings attached,” mixed-case treatment labels and “Register Now” for an inquiry. |

### Headlines and benefits

Name the service or decision early. Add a location, format, availability cue or audience only when the page supports it. In body copy, aim for one idea per sentence. Read each section aloud. Review sentences over roughly 24 words, especially on mobile. Make each benefit concrete by describing what the customer will do, see or ask during the experience.

For example, “Tanyakan format, durasi, dan jadwal sesi Reformer Pilates di klub pilihan Anda” gives a beginner a way to prepare. “Transforms how your body moves and performs” raises expectations without explaining a session. For coaching, terms such as “rencana latihan” and “umpan balik dari trainer” describe service mechanics. Credentials, assessments, results and service availability require a verified source and an owner. For RED Seitai and Pilates, qualified reviewers should approve claims and scope before those claims enter marketing copy. Where approvals are missing, describe observable actions and availability.

### CTAs and forms

| Visitor's next action | Suggested label |
| --- | --- |
| Open the gym membership page | Lihat Membership |
| Start a membership inquiry | Tanya Biaya dan Akses Membership |
| Open branch directory | Cari Klub RED FITNESS |
| Open timetable | Lihat Jadwal Kelas |
| Message a selected club | Hubungi Klub via WhatsApp |
| Submit a request for a trial | Kirim Pengajuan Free Trial |
| Open an approved corporate inquiry | Tanyakan Membership Perusahaan |

Keep the task, label and destination aligned. Mention WhatsApp when it opens a chat. Use “Ajukan” for a request and “Pesan” only for a workflow that supports a booking. Add a helper line when the next step depends on a club response. Explain required fields consistently. Tell visitors whether the submission is received, still unconfirmed or scheduled. Keep consent language and links easy to read and confirm them with the privacy owner.

### Examples for review

| Existing language to revise | Proposed direction |
| --- | --- |
| “TRAIN BETTER. ACHIEVE MORE.” | “Gym, kelas, dan personal training RED FITNESS.” |
| “ROCKSTAR-WORTHY WORKOUTS.” | “Lihat Jadwal Kelas di Klub Anda.” |
| “CHECK OUT NOW” on corporate promo | “Tanyakan Membership Perusahaan” after approval of destination and offer. |
| “Your data is safe and will never be shared with third parties.” | “Lihat Kebijakan Privasi” linked to the approved policy. Add any required acknowledgment after legal review. |
| “Ideal for office workers, people with sedentary lifestyles, or those experiencing back discomfort.” | Describe the verified RED Seitai technique and what takes place during the session, with clinical or suitability language approved by a qualified reviewer. |
| “Find a Club” and “Pilih layanan” | Keep these short, direct patterns where the surrounding locale matches. |

## Vale draft

Vale is an open-source prose linter and is appropriate for consistent terminology, phrase review and sentence length. It sees the edited text passed to it. A reviewer still needs to check language naturalness, placement, claim evidence and whether a button actually works.

The optional rules under [vale](vale/) use warning or suggestion severity. Run from the audit directory with `vale --config=vale/.vale.ini approved-copy.md` after exporting clean copy for review. Exclude verbatim evidence, quoted testimonials, third-party product names, medical references and URLs from exports where feasible. Brand name rules are intentionally case-sensitive. The terminology rule only checks variants of house names. Mixed-language choices still need review in context. Pilot on one homepage section, one app-like form and one Indonesian article before expanding. Keep it out of production and publishing checks until Marketing has tuned false positives. [Vale project](https://github.com/errata-ai/vale)

Tested with Vale 3.13.0. All five rules fired on a controlled sample. A pass over the rendered evidence yielded 56 sentence-length, 38 promotional-claim, 28 terminology, 13 generic-phrase and three CTA flags. Styling, repeated shared copy, quotations, animation fragments and catalog labels affect the counts. Use the flags as prompts for review.
