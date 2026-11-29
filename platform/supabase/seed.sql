-- Seed: catalogue (SAMPLE prices from the website; replace with the client's real price list), clubs and plans.
insert into public.packages (id, category, name, tag, tests_count, report_hours, includes, fasting, price, mrp, sort) values
('fb1','full','Full Body Checkup Essential','Most booked',64,24,array['CBC','Lipid profile','Liver & kidney','Thyroid','Blood sugar']::text[],true,1299,2600,10),
('fb2','full','Full Body Checkup Advanced','Best value',86,24,array['Everything in Essential','Vitamin D & B12','HbA1c','Iron studies']::text[],true,2199,4800,20),
('fb3','full','Full Body Checkup Basic',null,45,24,array['CBC, ESR','Lipid profile','Blood sugar','Urine routine']::text[],true,899,1800,30),
('db1','diabetes','Diabetes Screening','Recommended',12,12,array['HbA1c','Fasting sugar','PP sugar','Urine microalbumin']::text[],true,699,1400,40),
('db2','diabetes','HbA1c Test',null,1,12,array['3-month average sugar']::text[],false,349,700,50),
('db3','diabetes','Diabetes Care Advanced',null,32,24,array['HbA1c, FBS, PPBS','Kidney profile','Lipid profile','Microalbumin']::text[],true,1499,3000,60),
('ht1','heart','Heart Health Checkup','Popular',18,24,array['Lipid profile','hs-CRP','Blood sugar']::text[],true,999,2000,70),
('ht2','heart','Lipid Profile',null,8,12,array['Total cholesterol','HDL, LDL','Triglycerides']::text[],true,349,700,80),
('ht3','heart','Cardiac Risk Advanced',null,40,36,array['Lipid profile','hs-CRP','Apolipoproteins','Homocysteine']::text[],true,2499,5200,90),
('th1','thyroid','Thyroid Profile (T3, T4, TSH)',null,3,12,array['Total T3','Total T4','TSH']::text[],false,399,800,100),
('th2','thyroid','Thyroid Profile Advanced',null,6,24,array['Free T3, free T4','TSH','Anti-TPO']::text[],false,999,2000,110),
('fv1','fever','Fever Panel','Monsoon',28,12,array['CBC with ESR','Dengue NS1','Malaria','Typhoid','Urine routine']::text[],false,899,1800,120),
('fv2','fever','Dengue NS1 Antigen',null,1,12,array['Early dengue detection']::text[],false,499,900,130),
('fv3','fever','Typhoid Test (Widal)',null,1,12,array['Salmonella antibodies']::text[],false,249,500,140),
('wm1','women','Women''s Wellness Checkup','For her',70,24,array['Thyroid','Iron studies','Vitamin D','Calcium','CBC']::text[],true,1799,3900,150),
('wm2','women','PCOD Screening',null,14,36,array['LH, FSH','Prolactin','Testosterone','Insulin']::text[],true,1499,3200,160),
('vt1','vitamin','Vitamin Check (D + B12)',null,2,24,array['Vitamin D (25-OH)','Vitamin B12']::text[],false,999,2400,170),
('vt2','vitamin','Vitamin D Test',null,1,24,array['Vitamin D (25-OH)']::text[],false,599,1400,180),
('kd1','kidney','Kidney Function Test',null,9,12,array['Urea, creatinine','Uric acid','Electrolytes']::text[],false,549,1100,190),
('lv1','liver','Liver Function Test',null,11,12,array['Bilirubin','SGOT, SGPT','Albumin, ALP']::text[],false,549,1100,200),
('al1','allergy','Allergy Screening',null,6,48,array['Total IgE','Eosinophil count','CBC']::text[],false,1199,2200,210),
('sn1','senior','Senior Citizen Checkup','For parents',78,24,array['Full body tests','HbA1c','Kidney & liver','Vitamin D']::text[],true,1999,4200,220),
('bp1','bp','Hypertension Screening',null,14,24,array['Lipid profile','Kidney function','Electrolytes','Blood sugar']::text[],true,799,1600,230),
('gt1','gut','Gut Health Panel',null,10,48,array['Stool routine','H. pylori','Liver function','CBC']::text[],false,1099,2200,240),
('bn1','bone','Bone Health Checkup',null,6,24,array['Calcium','Vitamin D','Phosphorus','ALP']::text[],false,899,1900,250),
('ob1','obesity','Obesity & Metabolic Panel',null,24,24,array['Lipid profile','Thyroid','HbA1c','Insulin']::text[],true,1499,3100,260),
('rs1','resp','Respiratory Health Panel',null,8,24,array['CBC with ESR','Total IgE','Eosinophil count','CRP']::text[],false,799,1600,270),
('ca1','cancer','Cancer Marker Screening',null,4,48,array['PSA (men) / CA-125 (women)','CEA','AFP']::text[],false,1999,4200,280),
('ah1','alcohol','Alcohol Impact Panel',null,15,24,array['Liver function','GGT','Lipid profile','CBC']::text[],true,999,2000,290),
('sx1','sexual','Sexual Wellness Panel',null,6,48,array['HIV','VDRL','Hepatitis B','Hepatitis C']::text[],false,1499,2900,300)
on conflict (id) do nothing;

insert into public.clubs (id, name, status) values
  ('diabetes', 'Diabetic Care Club', 'open'), ('heart', 'Heart & BP Club', 'coming_soon'), ('thyroid', 'Thyroid Care Club', 'coming_soon'),
  ('kidney', 'Kidney Care Club', 'coming_soon'), ('immunity', 'Immunity Shield Club', 'coming_soon'), ('allergy', 'Allergy Care Club', 'coming_soon')
on conflict (id) do nothing;
insert into public.club_plans (id, club_id, tier, name, description) values
  ('dm-essential', 'diabetes', 1, 'Essential Care', 'Stable Type 2, routine tracking'),
  ('dm-advanced', 'diabetes', 2, 'Advanced Control', 'Active management'),
  ('dm-360', 'diabetes', 3, '360° Shield', 'Complex care, co-morbidities')
on conflict (id) do nothing;
