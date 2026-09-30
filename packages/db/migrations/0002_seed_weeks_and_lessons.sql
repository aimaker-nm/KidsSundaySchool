-- 0002_seed_weeks_and_lessons.sql
-- Seed content: weeks 1-3 and the 12 lessons (3 weeks x 4 age groups).
-- Consolidated from legacy schema.sql (weeks), lessons-seed.sql (lessons) and
-- schema-update.sql (teaching_extra). Lesson text is carried over verbatim.
-- INSERT OR IGNORE keeps this file safe to re-run on a database that already
-- holds these rows (e.g. the baselined production database).

INSERT OR IGNORE INTO weeks (id, title, theme, big_truth) VALUES
  (1, 'Blessed to Be a Blessing', 'God blesses us so we can bless others', 'God''s blessings flow through us to the world'),
  (2, 'Obedience Pleases God', 'Choosing to obey God in everything', 'Obedience is better than sacrifice'),
  (3, 'God''s Power Helps Us', 'We can do all things through Christ', 'God''s power helps me every day');


-- ---- WEEK 1 -- Blessed to Be a Blessing ----

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w1-age-0-4', 1, '0-4',
  'God loves a cheerful giver.',
  '2 Corinthians 9:7',
  '["God blesses us with good things (Genesis 1:28)","When we share, God gives us more (Luke 6:38)","Giving makes God happy (2 Corinthians 9:7)"]',
  '["God blesses me","I can share with others","Giving makes God happy"]',
  'I will share with my friends and family this week!',
  '{"activity":"I can be a blessing!","prompt":"Draw a picture of how you can help or share with someone.","prayerGuide":"Dear God, thank you for blessing me. Help me to share with others and be a blessing. In Jesus name, Amen."}',
  '{"introduction":"God blesses us so we can bless others. When we share, we show God''s love.","activity_note":"See activity page.","confession":"I will be a blessing to others.","closing_prayer":"Help me to share and be a blessing every day.","think_about_it":"What is one thing you can share with someone today?","video_description":"Watch the video to learn how God wants us to be a blessing to others.","song":{"title":"I Am Blessed","lyrics":"I am blessed, yes I am,\nI can share with everyone!\nGod has blessed me, yes He has,\nSo I can bless others too!\n(Clap, clap!)","actions":["Clap your hands.","Share with a friend.","Thank God for your blessings."]}}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w1-age-5-9', 1, '5-9',
  'God loves a cheerful giver.',
  '2 Corinthians 9:7',
  '["Genesis 12:1-2 — God blessed Abraham so he could be a blessing to others","Luke 6:38 — Give and it will be given to you, pressed down and overflowing","2 Corinthians 9:7 — God loves a cheerful giver, not one who gives reluctantly"]',
  '["God blesses us so we can bless others","We can be a blessing in many ways — words, actions, sharing","A cheerful heart makes giving feel easy"]',
  'This week I will find one way to be a blessing to someone around me!',
  '{"activity":"I am a blessing!","prompt":"Write or draw 3 ways you can be a blessing to others this week. Which one will you do first?","prayerGuide":"Dear God, thank you for all the ways you have blessed me. Help me to share those blessings with others cheerfully. In Jesus name, Amen."}',
  '{"introduction":"God blesses us with a purpose — to bless others. A cheerful giver shows God''s heart.","activity_note":"See activity page.","confession":"I will share my blessings with others.","closing_prayer":"Lord, help me to give cheerfully and be a blessing this week.","think_about_it":"1. How has God blessed you this week?\n2. Who can you be a blessing to?\n3. What makes giving feel good?","video_description":"Watch the video to discover how we can be a blessing to those around us."}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w1-age-10-12', 1, '10-12',
  'God loves a cheerful giver.',
  '2 Corinthians 9:7',
  '["Genesis 12:1-2 — God blessed Abraham with a purpose: to be a blessing to all nations","Acts 20:35 — Jesus said it is more blessed to give than to receive","Luke 6:38 — Generosity multiplies; what we give out comes back to us"]',
  '["God blesses us with a purpose — to bless others","Being a blessing requires action, not just good intentions","Our gifts and blessings grow when we share them generously"]',
  'I will intentionally use one gift or resource God has given me to serve someone this week.',
  '{"activity":"Count your blessings!","prompt":"List 3 blessings God has given you. Next to each one, write one specific way you can use that blessing to bless someone else this week.","prayerGuide":"Lord, open my eyes to see the blessings around me and give me a generous heart to share them. In Jesus name, Amen."}',
  '{"introduction":"Being a blessing is not just about money — it is about using everything God has given you to serve others.","activity_note":"See activity page.","confession":"I commit to using my gifts to bless others.","closing_prayer":"Father, show me how to use what You have given me to make a difference for someone this week.","think_about_it":"1. What gifts or talents has God given you?\n2. How can you use them to bless others?\n3. What does it mean to be a channel of God''s blessing?","video_description":"Watch the video to explore how God calls us to live as blessings in the world."}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w1-age-13-19', 1, '13-19',
  'God loves a cheerful giver.',
  '2 Corinthians 9:7',
  '["Genesis 12:1-2 — God''s covenant with Abraham was built on a cycle of blessing: receive, then give","2 Corinthians 9:6-8 — Generosity is a Kingdom principle; sow generously, reap generously","Proverbs 11:24-25 — One person gives freely yet gains more; another withholds and comes to poverty"]',
  '["God calls us to be channels of His blessing, not reservoirs","True generosity requires sacrifice and intentional action","Your generation has the potential to change the world by choosing to give"]',
  'I will commit to one act of intentional generosity this week — blessing someone who cannot repay me.',
  '{"activity":"Living as a blessing","prompt":"What gifts, talents, time, or resources has God given you? Write an action plan for how you will use ONE of them to bless someone this week. How does this reflect God''s character?","prayerGuide":"Father, make me a generous person who reflects Your heart. Help me to give sacrificially and cheerfully, trusting You to provide. In Jesus name, Amen."}',
  '{"introduction":"God''s economy works differently from the world''s — generosity multiplies rather than diminishes. You are blessed to be a blessing.","activity_note":"See activity page.","confession":"I choose to live as a blessing, not just a receiver.","closing_prayer":"Father, break the spirit of selfishness in me. Make me a generous person who reflects Your heart to this generation.","think_about_it":"1. In what areas are you holding back from being generous?\n2. What would it look like to truly live as someone blessed to be a blessing?\n3. How does generosity reflect God''s character?","video_description":"Watch the video to understand the Kingdom principle of being blessed to be a blessing."}'
);


-- ---- WEEK 2 -- Obedience Pleases God ----

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w2-age-0-4', 2, '0-4',
  'Children, obey your parents in the Lord, for this is right.',
  'Ephesians 6:1',
  '["Ephesians 6:1 — God tells children to obey their parents","1 Samuel 15:22 — Obeying God makes Him happy","Colossians 3:20 — Obeying your parents pleases God"]',
  '["God is happy when I listen","Obeying shows I love God","I obey every day"]',
  'When my parents ask me to do something, I will obey quickly and with a happy heart!',
  '{"activity":"I will obey!","prompt":"Draw a time you obeyed. How did it make you feel? How do you think it made God feel?","prayerGuide":"Dear God, thank you for helping me obey. Help me to always listen and obey. Thank you for loving me. In Jesus name, Amen."}',
  '{"introduction":"God is happy when I listen. Obeying shows I love God.","activity_note":"See activity page.","confession":"I obey God.","closing_prayer":"Help me to obey always.","think_about_it":"What is one thing you can obey today?","video_description":"Watch the video to learn that God wants me to obey.","song":{"title":"I Will Obey","lyrics":"I will obey, I will obey,\nGod is happy when I obey!\nI will obey, I will obey,\nGod is happy when I obey!\n(Clap, clap!)","actions":["👏 Clap your hands.","❤️ Love God.","😊 Obey every day."]}}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w2-age-5-9', 2, '5-9',
  'Children, obey your parents in the Lord, for this is right.',
  'Ephesians 6:1 (NIV)',
  '["Ephesians 6:1 — God commands children to obey their parents as an act of worship","1 Samuel 15:22 — Obedience is better than sacrifice; God values a willing heart","Deuteronomy 28:1-3 — When we obey God''s commands, He brings blessings into our lives"]',
  '["Obeying shows love and respect for God and our parents","God blesses those who choose to obey","We can ask God to help us obey even when it is hard"]',
  'This week, when I face a chance to obey or disobey, I will choose to obey!',
  '{"activity":"Draw a time you will obey","prompt":"Think of one situation this week where it might be hard to obey. Draw or write what you will do. Why is that the right choice?","prayerGuide":"Dear God, help me to obey quickly and with a happy heart. Thank you for loving me. In Jesus name, Amen."}',
  '{"introduction":"Obeying shows love and respect. God wants us to obey in love, not just because we have to.","activity_note":"See activity page.","confession":"I choose to obey always.","closing_prayer":"Dear God, help me to obey quickly and with a happy heart. In Jesus'' name, Amen.","think_about_it":"1. Why is obedience important?\n2. What happens when we obey?\n3. Who can help us to obey?","video_description":"Watch the video to learn why obedience pleases God."}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w2-age-10-12', 2, '10-12',
  'Children, obey your parents in the Lord, for this is right.',
  'Ephesians 6:1',
  '["Genesis 22:1-12 — Abraham obeyed God in the hardest possible moment, proving that obedience is a matter of trust","1 Samuel 15:22 — God cares more about obedience than religious rituals or outward show","Exodus 19:5 — God''s covenant promises are tied to obedience; it opens the door to His best for us"]',
  '["Obedience is a choice that comes from the heart, not just following rules","God sees our obedience as evidence that we truly trust Him","Character is built through consistent obedience even when no one is watching"]',
  'I will identify one area where God is asking me to obey this week, and I will do it.',
  '{"activity":"Read the scenario and answer","prompt":"Your teacher gives instructions but others keep talking and ignore them. 1. What will you do? 2. Why is obedience important in this moment? 3. How does obeying please God? Write ONE way you will obey this week.","prayerGuide":"Dear God, help me to obey You in every situation. I want to honour You with my choices. In Jesus name, Amen."}',
  '{"introduction":"Obedience requires choice. God sees obedience as a matter of the heart, not just outward behaviour. Character shapes destiny.","activity_note":"See activity page.","confession":"I choose to obey God even when it is hard.","closing_prayer":"Dear God, help me to obey You in every situation. I want to honour You with my choices. In Jesus'' name, Amen.","think_about_it":"1. What is God asking you to obey right now?\n2. What will you do if it is hard to obey?\n3. How does obedience show that we love God?","video_description":"Watch the video to understand how obedience shapes your character and future."}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w2-age-13-19', 2, '13-19',
  'Children, obey your parents in the Lord, for this is right.',
  'Ephesians 6:1',
  '["Romans 6:12-13, 17 — We present ourselves as instruments of righteousness; obedience is an act of surrender to God","1 Samuel 15:22 — True worship is expressed through obedience, not religious performance","Genesis 22 — Abraham''s obedience did not make logical sense, yet it became the foundation of God''s covenant promise"]',
  '["Obedience requires character — it shapes who you are becoming","Every choice to obey or disobey is forming your identity and your future","Choosing obedience when it is costly is the highest form of worship"]',
  'I will choose obedience in one specific area this week, even when it is hard or no one is watching.',
  '{"activity":"My plan: I will choose obedience","prompt":"Read the scenario: You see a friend cheat and pressure you to join in. 1. What will you do? 2. How does your choice reflect your faith? 3. How does this obedience honour God? Write your personal commitment below.","prayerGuide":"Heavenly Father, I want to choose obedience even when it costs me. I commit my decisions to You. Strengthen me by Your Spirit. In Jesus name, Amen."}',
  '{"introduction":"Obedience requires character. Every decision to obey or disobey is shaping who you are becoming. Choose wisely.","activity_note":"See activity page.","confession":"I will choose obedience even when no one is watching.","closing_prayer":"Heavenly Father, I want to choose obedience even when it costs me. I commit my decisions to You. In Jesus'' name, Amen.","think_about_it":"1. Why is it important to obey God even when no one is watching?\n2. How does disobedience affect your future?\n3. What will you choose when it is not easy?","video_description":"Watch this video to understand how obedience affects your future and reflects your faith."}'
);


-- ---- WEEK 3 -- God's Power Helps Us ----

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w3-age-0-4', 3, '0-4',
  'I can do all things through Christ who gives me strength.',
  'Philippians 4:13',
  '["Daniel 3:17 — God was with Shadrach, Meshach, and Abednego and kept them safe","Psalm 46:1 — God is our refuge and help whenever we need Him","2 Timothy 1:7 — God gives us power, love, and self-control, not fear"]',
  '["God gives me strength","I do not need to be afraid","We can always trust God"]',
  'When I feel scared or weak, I will remember to ask God for His strength!',
  '{"activity":"God gives me strength!","prompt":"Draw a time you felt strong with God. Then colour the shield — it shows God''s protection over you!","prayerGuide":"Dear God, thank you that You are always with me. When I feel scared, help me to remember Your power. In Jesus name, Amen."}',
  '{"introduction":"God is always with me. When I feel scared, God gives me strength and power.","activity_note":"See activity page.","confession":"God''s power helps me every day.","closing_prayer":"Dear God, thank You that You are always with me. Help me to remember Your power when I feel scared. In Jesus'' name, Amen.","think_about_it":"When do you need God''s strength the most?","video_description":"Watch the video and learn how God gives us strength to do hard things.","song":{"title":"God Is With Me","lyrics":"God is with me, yes He is!\nHe gives me strength, I can do it!\nGod is with me,\nI can trust Him always!\n(Clap, clap!)","actions":["🙌 Raise your hands to God.","💪 Flex your arms — God makes you strong!","❤️ God is always with you."]}}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w3-age-5-9', 3, '5-9',
  'I can do all things through Christ who gives me strength.',
  'Philippians 4:13',
  '["Daniel 3:17 — God was with Shadrach, Meshach, and Abednego in the fiery furnace and protected them","Psalm 46:1 — God is our refuge and strength, a very present help in trouble","2 Timothy 1:7 — God has not given us a spirit of fear, but of power, love, and a sound mind"]',
  '["God is always with us, even in hard situations","God gives us strength to face difficult things","We can trust God completely in every situation"]',
  'When I face a challenge this week, I will remember that God''s power is enough for me!',
  '{"activity":"I can trust God''s power!","prompt":"Draw a time God helped you be strong. Then answer: Who gives you strength? Colour the strong hands at the bottom of the page.","prayerGuide":"Dear God, thank you that I can do all things through You. Help me to trust Your power and not be afraid. In Jesus name, Amen."}',
  '{"introduction":"God''s power is real and available to us. We do not face hard things alone — God is our strength.","activity_note":"See activity page.","confession":"I can do all things through Christ who gives me strength.","closing_prayer":"Dear God, thank You that I can do all things through You. Help me to trust Your power. In Jesus'' name, Amen.","think_about_it":"1. When have you needed God''s help to be strong?\n2. What happened when you trusted God?\n3. Who gives you strength?","video_description":"Watch the video and learn how God gives us strength to do hard things."}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w3-age-10-12', 3, '10-12',
  'I can do all things through Christ who gives me strength.',
  'Philippians 4:13',
  '["Daniel 3:17 — God''s presence brought supernatural courage into an impossible situation — the furnace did not harm them","Psalm 46:1 — God is not just powerful in theory; He is an ever-present help in real trouble","2 Timothy 1:7 — God''s Spirit inside us is not timid; it is bold, loving, and clear-minded"]',
  '["God is with us in our most difficult moments, not just the easy ones","God does not remove every hard situation, but He empowers us to go through it","When we feel weak, that is when God''s power is most clearly seen"]',
  'I will trust in God''s power to help me face one specific challenge I am dealing with this week.',
  '{"activity":"God''s power in my life!","prompt":"Write one challenge you are facing this week. How can God''s power help you in this situation? Then pray about it — write a short prayer asking God for His strength.","prayerGuide":"Lord, I bring my challenges to You. I believe You are greater than anything I face. Fill me with Your strength and courage. In Jesus name, Amen."}',
  '{"introduction":"God''s power is not just for Bible heroes — it is available to you right now. He is an ever-present help in trouble.","activity_note":"See activity page.","confession":"God''s power is greater than anything I face.","closing_prayer":"Lord, I bring my challenges to You. I believe You are greater than anything I face. Fill me with Your strength and courage. In Jesus'' name, Amen.","think_about_it":"1. What situations are hard for you right now?\n2. How can God''s power help you face them?\n3. What does it mean to be strong in the Lord?","video_description":"Watch the video to discover how God gives us the strength to live with courage and faith."}'
);

INSERT OR IGNORE INTO lessons
  (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
VALUES (
  'lesson-w3-age-13-19', 3, '13-19',
  'I can do all things through Christ who gives me strength.',
  'Philippians 4:13',
  '["Daniel 3:17 — Shadrach, Meshach, and Abednego declared their trust in God BEFORE they saw the outcome — that is faith powered by God''s strength","2 Corinthians 12:9-10 — God''s power is made perfect in weakness; Paul learned to boast in his weakness so that Christ''s power could rest on him","Philippians 4:11-13 — Paul wrote this from prison; the power to do all things is not about circumstances but about Christ dwelling within"]',
  '["God''s power is made perfect in our weakness, not our strength","God does not just call the equipped — He equips the called through His power","We can do all things through Christ — this is a promise for every area of life, including the hardest ones"]',
  'I will actively choose to rely on God''s power in one area of my life this week, not my own strength.',
  '{"activity":"Living by God''s power!","prompt":"What area of your life do you need God''s strength the most right now? What truth from this week will you hold onto when things get tough? Write a prayer of commitment — ask God to help you rely on His power every day, not your own.","prayerGuide":"Father, I confess I often try to handle things in my own strength. Teach me to rely on Your power. Let Your strength be made perfect in my weakness. In Jesus name, Amen."}',
  '{"introduction":"God''s power is made perfect in weakness. When you feel you cannot go on, that is precisely when God''s strength shows up most powerfully.","activity_note":"See activity page.","confession":"I will rely on God''s power, not my own strength.","closing_prayer":"Father, I confess I often try to handle things in my own strength. Teach me to rely on Your power. Let Your strength be made perfect in my weakness. In Jesus'' name, Amen.","think_about_it":"1. In what area of your life do you most need God''s power?\n2. What does it mean to boast in weakness like Paul did?\n3. How can relying on God''s power make you more effective?","video_description":"Watch the video to learn how God''s power enables us to overcome, serve, and make a difference."}'
);
