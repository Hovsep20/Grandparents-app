/**
 * A small, plain-language medicine guide for the demo. It explains what a medicine is for and warns about
 * combinations, allergies and illnesses from the person's own health profile. It never gives doses and never
 * tells anyone to stop a prescribed medicine: it always points to a pharmacist or doctor.
 * Prices are demo values, not real offers.
 */
export type Language = 'hy' | 'ru'
export type Text = Record<Language, string>
const t = (hy: string, ru: string): Text => ({ hy, ru })

export type MedGroup = 'nsaid' | 'paracetamol' | 'metamizole' | 'anticoagulant' | 'antiplatelet' | 'raas' | 'diuretic' | 'ccb'
  | 'betablocker' | 'statin' | 'antidiabetic' | 'ppi' | 'thyroid' | 'nitrate' | 'sedative' | 'decongestant'

export type Medicine = {
  id: string
  name: Text
  /** Other names people say or see on the box: brands, Latin, Russian spellings. */
  aliases: string[]
  groups: MedGroup[]
  /** Usually taken on a doctor's prescription. */
  prescription: boolean
  priceAmd: number
  pack: Text
  use: Text
  cautions: Text[]
}

export const medicines: Medicine[] = [
  { id: 'paracetamol', name: t('Պարացետամոլ', 'Парацетамол'), aliases: ['paracetamol', 'panadol', 'панадол', 'эффералган', 'efferalgan', 'acetaminophen', 'ացետամինոֆեն'],
    groups: ['paracetamol'], prescription: false, priceAmd: 450, pack: t('500 մգ, 20 հաբ', '500 мг, 20 таблеток'),
    use: t('Ցավը և ջերմությունը իջեցնելու համար։', 'От боли и температуры.'),
    cautions: [
      t('Մի գերազանցեք տուփի վրա գրված չափը․ շատը վտանգավոր է լյարդի համար։', 'Не превышайте дозу с упаковки: передозировка опасна для печени.'),
      t('Մրսածության փոշիներում (Theraflu, Coldrex) նույնպես պարացետամոլ կա․ միասին մի խմեք։', 'В порошках от простуды (Терафлю, Колдрекс) тоже есть парацетамол — не пейте вместе.'),
      t('Ալկոհոլի հետ չի կարելի։', 'Нельзя с алкоголем.'),
    ] },
  { id: 'ibuprofen', name: t('Իբուպրոֆեն', 'Ибупрофен'), aliases: ['ibuprofen', 'nurofen', 'нурофен', 'իբուֆեն', 'ибуфен'],
    groups: ['nsaid'], prescription: false, priceAmd: 900, pack: t('200 մգ, 20 հաբ', '200 мг, 20 таблеток'),
    use: t('Ցավի, բորբոքման և ջերմության դեմ։', 'От боли, воспаления и температуры.'),
    cautions: [
      t('Խմեք ուտելուց հետո՝ ստամոքսը պաշտպանելու համար։', 'Принимайте после еды, чтобы беречь желудок.'),
      t('Կարող է բարձրացնել ճնշումը և ծանրաբեռնել երիկամները։', 'Может повышать давление и нагружать почки.'),
      t('Արյան նոսրացնող դեղերի հետ արյունահոսության վտանգ կա։', 'Вместе с разжижающими кровь лекарствами есть риск кровотечения.'),
    ] },
  { id: 'diclofenac', name: t('Դիկլոֆենակ', 'Диклофенак'), aliases: ['diclofenac', 'voltaren', 'вольтарен', 'վոլտարեն', 'диклак'],
    groups: ['nsaid'], prescription: false, priceAmd: 1600, pack: t('գել, 50 գ', 'гель, 50 г'),
    use: t('Հոդերի և մեջքի ցավի դեմ (գել կամ հաբ)։', 'От боли в суставах и спине (гель или таблетки).'),
    cautions: [
      t('Գելը ավելի անվտանգ է, քան հաբը, բայց մի քսեք վնասված մաշկին։', 'Гель безопаснее таблеток, но не наносите на повреждённую кожу.'),
      t('Հաբերը կարող են վնասել ստամոքսը, երիկամները և բարձրացնել ճնշումը։', 'Таблетки могут вредить желудку и почкам и повышать давление.'),
    ] },
  { id: 'aspirin-cardio', name: t('Ասպիրին կարդիո', 'Аспирин кардио'), aliases: ['aspirin', 'аспирин', 'ասպիրին', 'кардиомагнил', 'cardiomagnyl', 'тромбо асс', 'թրոմբո', 'ацетилсалицил'],
    groups: ['antiplatelet'], prescription: true, priceAmd: 1500, pack: t('100 մգ, 28 հաբ', '100 мг, 28 таблеток'),
    use: t('Արյան մակարդուկների դեմ՝ սիրտը և ուղեղը պաշտպանելու համար, բժշկի նշանակմամբ։', 'Против тромбов, для защиты сердца и мозга, по назначению врача.'),
    cautions: [
      t('Արյունահոսության վտանգ՝ մանավանդ իբուպրոֆենի կամ վարֆարինի հետ։', 'Риск кровотечения, особенно с ибупрофеном или варфарином.'),
      t('Ստամոքսի ցավ կամ սև կղանք՝ անմիջապես դիմեք բժշկի։', 'Боль в желудке или чёрный стул — сразу к врачу.'),
      t('Մի դադարեցրեք առանց բժշկի։', 'Не прекращайте без врача.'),
    ] },
  { id: 'metamizole', name: t('Անալգին', 'Анальгин'), aliases: ['analgin', 'metamizole', 'метамизол', 'баралгин', 'baralgin', 'մետամիզոլ'],
    groups: ['metamizole'], prescription: false, priceAmd: 400, pack: t('500 մգ, 10 հաբ', '500 мг, 10 таблеток'),
    use: t('Ցավի և ջերմության դեմ։', 'От боли и температуры.'),
    cautions: [
      t('Հազվադեպ վտանգավոր փոփոխություն է առաջացնում արյան մեջ․ ջերմություն, կոկորդի ցավ կամ բերանի խոցեր՝ դիմեք բժշկի։', 'Редко вызывает опасные изменения крови: при температуре, боли в горле или язвах во рту — к врачу.'),
      t('Երկար ժամանակ մի ընդունեք առանց բժշկի։', 'Не принимайте долго без врача.'),
    ] },
  { id: 'amlodipine', name: t('Ամլոդիպին', 'Амлодипин'), aliases: ['amlodipine', 'norvasc', 'норваск', 'нормодипин', 'normodipine'],
    groups: ['ccb'], prescription: true, priceAmd: 1200, pack: t('5 մգ, 30 հաբ', '5 мг, 30 таблеток'),
    use: t('Բարձր ճնշման և սրտի ցավի (ստենոկարդիայի) դեմ։', 'От высокого давления и боли в сердце (стенокардии).'),
    cautions: [
      t('Կարող է առաջացնել կոճերի այտուց և գլխապտույտ։', 'Может вызывать отёки лодыжек и головокружение.'),
      t('Վեր կացեք դանդաղ։ Մի դադարեցրեք առանց բժշկի։', 'Вставайте медленно. Не прекращайте без врача.'),
    ] },
  { id: 'enalapril', name: t('Էնալապրիլ', 'Эналаприл'), aliases: ['enalapril', 'enap', 'энап', 'берлиприл', 'berlipril', 'էնապ'],
    groups: ['raas'], prescription: true, priceAmd: 700, pack: t('10 մգ, 20 հաբ', '10 мг, 20 таблеток'),
    use: t('Բարձր ճնշման և սրտի անբավարարության դեմ։', 'От высокого давления и сердечной недостаточности.'),
    cautions: [
      t('Կարող է առաջացնել չոր հազ՝ ասեք բժշկին։', 'Может вызывать сухой кашель — скажите врачу.'),
      t('Իբուպրոֆենի տիպի ցավազրկողները թուլացնում են ազդեցությունը։', 'Обезболивающие типа ибупрофена ослабляют действие.'),
    ] },
  { id: 'lisinopril', name: t('Լիզինոպրիլ', 'Лизиноприл'), aliases: ['lisinopril', 'диротон', 'diroton', 'դիրոտոն'],
    groups: ['raas'], prescription: true, priceAmd: 1500, pack: t('10 մգ, 28 հաբ', '10 мг, 28 таблеток'),
    use: t('Բարձր ճնշման և սրտի անբավարարության դեմ։', 'От высокого давления и сердечной недостаточности.'),
    cautions: [
      t('Կարող է առաջացնել չոր հազ և գլխապտույտ։', 'Может вызывать сухой кашель и головокружение.'),
      t('Իբուպրոֆենի տիպի ցավազրկողները թուլացնում են ազդեցությունը։', 'Обезболивающие типа ибупрофена ослабляют действие.'),
    ] },
  { id: 'losartan', name: t('Լոզարտան', 'Лозартан'), aliases: ['losartan', 'lozap', 'лозап', 'cozaar', 'лориста', 'lorista'],
    groups: ['raas'], prescription: true, priceAmd: 2500, pack: t('50 մգ, 30 հաբ', '50 мг, 30 таблеток'),
    use: t('Բարձր ճնշման դեմ և երիկամների պաշտպանության համար շաքարախտի դեպքում։', 'От высокого давления и для защиты почек при диабете.'),
    cautions: [
      t('Կարող է առաջացնել գլխապտույտ։', 'Может вызывать головокружение.'),
      t('Կալիումը և երիկամները ստուգեք այնքան, որքան ասում է բժիշկը։', 'Проверяйте калий и почки так часто, как говорит врач.'),
    ] },
  { id: 'bisoprolol', name: t('Բիսոպրոլոլ', 'Бисопролол'), aliases: ['bisoprolol', 'concor', 'конкор', 'կոնկոր'],
    groups: ['betablocker'], prescription: true, priceAmd: 2000, pack: t('5 մգ, 30 հաբ', '5 мг, 30 таблеток'),
    use: t('Ճնշման, սրտի հաճախ զարկերի և սրտի անբավարարության դեմ։', 'От давления, частого пульса и сердечной недостаточности.'),
    cautions: [
      t('Երբեք կտրուկ մի դադարեցրեք՝ վտանգավոր է սրտի համար։', 'Никогда не бросайте резко — опасно для сердца.'),
      t('Դանդաղ զարկեր, ուժեղ հոգնածություն՝ ասեք բժշկին։', 'Редкий пульс, сильная усталость — скажите врачу.'),
    ] },
  { id: 'hydrochlorothiazide', name: t('Հիպոթիազիդ', 'Гипотиазид'), aliases: ['hydrochlorothiazide', 'гидрохлоротиазид', 'hypothiazid', 'հիդրոքլորթիազիդ'],
    groups: ['diuretic'], prescription: true, priceAmd: 900, pack: t('25 մգ, 20 հաբ', '25 мг, 20 таблеток'),
    use: t('Ջրահան դեղ՝ ճնշման և այտուցների դեմ։', 'Мочегонное — от давления и отёков.'),
    cautions: [
      t('Ավելի հաճախ միզարձակում․ ավելի լավ է խմել առավոտյան։', 'Чаще мочеиспускание — лучше принимать утром.'),
      t('Շոգին հետևեք, որ ջրազրկում չլինի։', 'В жару следите, чтобы не было обезвоживания.'),
    ] },
  { id: 'metformin', name: t('Մետֆորմին', 'Метформин'), aliases: ['metformin', 'siofor', 'сиофор', 'glucophage', 'глюкофаж', 'սիոֆոր'],
    groups: ['antidiabetic'], prescription: true, priceAmd: 1500, pack: t('850 մգ, 60 հաբ', '850 мг, 60 таблеток'),
    use: t('2-րդ տիպի շաքարախտի դեպքում արյան շաքարը իջեցնելու համար։', 'Снижает сахар крови при диабете 2 типа.'),
    cautions: [
      t('Խմեք ուտելու ժամանակ կամ անմիջապես հետո։', 'Принимайте во время или сразу после еды.'),
      t('Սկզբում կարող է առաջացնել սրտխառնոց կամ փորլուծություն։', 'Вначале может вызывать тошноту или понос.'),
      t('Երիկամները ստուգեք բժշկի ասածով։ Ալկոհոլից խուսափեք։', 'Проверяйте почки, как говорит врач. Избегайте алкоголя.'),
    ] },
  { id: 'atorvastatin', name: t('Ատորվաստատին', 'Аторвастатин'), aliases: ['atorvastatin', 'atoris', 'аторис', 'lipitor', 'липримар', 'ատորիս'],
    groups: ['statin'], prescription: true, priceAmd: 3500, pack: t('20 մգ, 30 հաբ', '20 мг, 30 таблеток'),
    use: t('Խոլեստերինը իջեցնելու և սիրտը պաշտպանելու համար։', 'Снижает холестерин и защищает сердце.'),
    cautions: [t('Անհասկանալի մկանային ցավ կամ թուլություն՝ ասեք բժշկին։', 'Необъяснимая боль или слабость в мышцах — скажите врачу.')] },
  { id: 'omeprazole', name: t('Օմեպրազոլ', 'Омепразол'), aliases: ['omeprazole', 'omez', 'омез', 'losec', 'лосек', 'օմեզ'],
    groups: ['ppi'], prescription: false, priceAmd: 1200, pack: t('20 մգ, 30 պատիճ', '20 мг, 30 капсул'),
    use: t('Այրոցի, ստամոքսի խոցի դեմ և ստամոքսը պաշտպանելու համար։', 'От изжоги, язвы и для защиты желудка.'),
    cautions: [
      t('Խմեք նախաճաշից առաջ։', 'Принимайте перед завтраком.'),
      t('Երկար ժամանակ ընդունելը քննարկեք բժշկի հետ։', 'Долгий приём обсудите с врачом.'),
    ] },
  { id: 'warfarin', name: t('Վարֆարին', 'Варфарин'), aliases: ['warfarin', 'варфарин'],
    groups: ['anticoagulant'], prescription: true, priceAmd: 2000, pack: t('2.5 մգ, 100 հաբ', '2,5 мг, 100 таблеток'),
    use: t('Արյունը նոսրացնում է՝ մակարդուկների դեմ։', 'Разжижает кровь — против тромбов.'),
    cautions: [
      t('Պարբերաբար արյան անալիզ (INR)՝ բժշկի ասածով։', 'Регулярный анализ крови (МНО), как скажет врач.'),
      t('Շատ դեղերի հետ վտանգավոր է․ նոր դեղ խմելուց առաջ հարցրեք բժշկին։', 'Опасен со многими лекарствами — перед новым лекарством спросите врача.'),
      t('Արյունահոսություն, մեծ կապտուկներ, սև կղանք՝ անմիջապես բժշկի։', 'Кровотечение, большие синяки, чёрный стул — сразу к врачу.'),
    ] },
  { id: 'levothyroxine', name: t('Լևոթիրօքսին', 'Левотироксин'), aliases: ['levothyroxine', 'l-thyroxine', 'л-тироксин', 'эутирокс', 'euthyrox', 'էութիրոքս', 'թիրօքսին'],
    groups: ['thyroid'], prescription: true, priceAmd: 1800, pack: t('50 մկգ, 100 հաբ', '50 мкг, 100 таблеток'),
    use: t('Վահանաձև գեղձի հորմոնի պակասի դեպքում։', 'При нехватке гормона щитовидной железы.'),
    cautions: [
      t('Խմեք դատարկ ստամոքսին՝ նախաճաշից 30–60 րոպե առաջ։', 'Натощак, за 30–60 минут до завтрака.'),
      t('Կալցիումից և երկաթից առանձին՝ մի քանի ժամ տարբերությամբ։', 'Отдельно от кальция и железа, с разницей в несколько часов.'),
    ] },
  { id: 'nitroglycerin', name: t('Նիտրոգլիցերին', 'Нитроглицерин'), aliases: ['nitroglycerin', 'нитроглицерин', 'нитроминт', 'nitromint'],
    groups: ['nitrate'], prescription: true, priceAmd: 900, pack: t('0.5 մգ, 40 հաբ', '0,5 мг, 40 таблеток'),
    use: t('Սրտի ցավի (ստենոկարդիայի) նոպայի ժամանակ՝ լեզվի տակ, բժշկի ասածով։', 'При приступе боли в сердце (стенокардии) — под язык, как сказал врач.'),
    cautions: [
      t('Ընդունելիս նստեք՝ կարող է գլխապտույտ լինել։', 'Принимайте сидя — может закружиться голова.'),
      t('Եթե ցավը 5 րոպեում չի անցնում՝ անմիջապես զանգեք 103։', 'Если боль не прошла за 5 минут — сразу звоните 103.'),
    ] },
  { id: 'corvalol', name: t('Կորվալոլ', 'Корвалол'), aliases: ['corvalol', 'корвалол', 'валокордин', 'valocordin', 'վալոկորդին'],
    groups: ['sedative'], prescription: false, priceAmd: 700, pack: t('կաթիլներ, 25 մլ', 'капли, 25 мл'),
    use: t('Հանգստացնող կաթիլներ։', 'Успокоительные капли.'),
    cautions: [
      t('Պարունակում է ֆենոբարբիտալ․ քնկոտություն և ընկնելու վտանգ։', 'Содержит фенобарбитал: сонливость и риск падений.'),
      t('Ալկոհոլի և քնաբերների հետ չի կարելի։', 'Нельзя с алкоголем и снотворными.'),
      t('Սրտի ցավի դեպքում չի օգնում՝ զանգեք 103։', 'При боли в сердце не помогает — звоните 103.'),
    ] },
  { id: 'theraflu', name: t('Թերաֆլյու', 'Терафлю'), aliases: ['theraflu', 'терафлю', 'coldrex', 'колдрекс', 'կոլդրեքս'],
    groups: ['paracetamol', 'decongestant'], prescription: false, priceAmd: 3000, pack: t('փոշի, 10 փաթեթ', 'порошок, 10 пакетиков'),
    use: t('Մրսածության ախտանիշների դեմ։', 'От симптомов простуды.'),
    cautions: [
      t('Պարունակում է պարացետամոլ․ մի խմեք պարացետամոլի հետ։', 'Содержит парацетамол — не пейте вместе с парацетамолом.'),
      t('Կարող է բարձրացնել ճնշումը և զարկերը։', 'Может повышать давление и пульс.'),
    ] },
]

export const medicineById = (id: string) => medicines.find(item => item.id === id)

export type ConditionId = 'hypertension' | 'diabetes' | 'heart' | 'kidney' | 'stomach' | 'joints' | 'thyroid'
export const conditions: { id: ConditionId; name: Text }[] = [
  { id: 'hypertension', name: t('Բարձր ճնշում', 'Высокое давление') },
  { id: 'diabetes', name: t('Շաքարախտ', 'Диабет') },
  { id: 'heart', name: t('Սրտի հիվանդություն', 'Болезнь сердца') },
  { id: 'kidney', name: t('Երիկամների հիվանդություն', 'Болезнь почек') },
  { id: 'stomach', name: t('Ստամոքսի խոց / գաստրիտ', 'Язва / гастрит') },
  { id: 'joints', name: t('Հոդերի ցավ / արթրիտ', 'Боль в суставах / артрит') },
  { id: 'thyroid', name: t('Վահանաձև գեղձ', 'Щитовидная железа') },
]

export type AllergyId = 'nsaid' | 'metamizole' | 'paracetamol' | 'penicillin'
export const allergies: { id: AllergyId; name: Text; groups: MedGroup[] }[] = [
  { id: 'nsaid', name: t('Ասպիրին / իբուպրոֆեն', 'Аспирин / ибупрофен'), groups: ['nsaid', 'antiplatelet'] },
  { id: 'metamizole', name: t('Անալգին', 'Анальгин'), groups: ['metamizole'] },
  { id: 'paracetamol', name: t('Պարացետամոլ', 'Парацетамол'), groups: ['paracetamol'] },
  { id: 'penicillin', name: t('Պենիցիլին', 'Пенициллин'), groups: [] },
]

/** What the safety checks need to know about the person. */
export type HealthContext = { conditions: ConditionId[]; allergies: AllergyId[]; medicineIds: string[] }

export type Warning = { level: 'high' | 'medium'; text: Text }

type Rule = { a: MedGroup; b: MedGroup; level: Warning['level']; text: Text }
const interactionRules: Rule[] = [
  { a: 'anticoagulant', b: 'nsaid', level: 'high', text: t('Արյան նոսրացնողի հետ՝ արյունահոսության մեծ վտանգ։', 'С разжижающим кровь — высокий риск кровотечения.') },
  { a: 'anticoagulant', b: 'antiplatelet', level: 'high', text: t('Երկու արյուն նոսրացնող միասին՝ արյունահոսության մեծ վտանգ։ Միայն եթե բժիշկն է այդպես նշանակել։', 'Два средства, разжижающих кровь, — высокий риск кровотечения. Только если так назначил врач.') },
  { a: 'antiplatelet', b: 'nsaid', level: 'medium', text: t('Ասպիրինի հետ՝ ստամոքսի արյունահոսության վտանգ, և կարող է թուլացնել ասպիրինի պաշտպանությունը։', 'С аспирином — риск кровотечения в желудке и ослабление защиты аспирина.') },
  { a: 'raas', b: 'nsaid', level: 'medium', text: t('Ճնշման դեղը կարող է վատ աշխատել, և երիկամները ծանրաբեռնվել։', 'Лекарство от давления может работать хуже, а почки — перегружаться.') },
  { a: 'diuretic', b: 'nsaid', level: 'medium', text: t('Ջրահանի հետ՝ ճնշման դեղը թուլանում է, երիկամները ծանրաբեռնվում են։', 'С мочегонным — слабее действие от давления, нагрузка на почки.') },
  { a: 'paracetamol', b: 'paracetamol', level: 'high', text: t('Երկուսում էլ պարացետամոլ կա․ միասին՝ լյարդի համար վտանգավոր չափ։', 'В обоих есть парацетамол: вместе — опасная для печени доза.') },
]

type ConditionRule = { group: MedGroup; condition: ConditionId; text: Text }
const conditionRules: ConditionRule[] = [
  { group: 'nsaid', condition: 'hypertension', text: t('Կարող է բարձրացնել ճնշումը։', 'Может повышать давление.') },
  { group: 'nsaid', condition: 'heart', text: t('Սրտի հիվանդության դեպքում՝ միայն բժշկի թույլտվությամբ։', 'При болезни сердца — только с разрешения врача.') },
  { group: 'nsaid', condition: 'kidney', text: t('Վնասակար է երիկամների համար։', 'Вредно для почек.') },
  { group: 'nsaid', condition: 'stomach', text: t('Կարող է վատացնել ստամոքսի խոցը կամ առաջացնել արյունահոսություն։', 'Может обострить язву или вызвать кровотечение.') },
  { group: 'decongestant', condition: 'hypertension', text: t('Կարող է բարձրացնել ճնշումը․ հարցրեք դեղագործին այլ տարբերակի մասին։', 'Может поднять давление — спросите фармацевта о другом варианте.') },
  { group: 'decongestant', condition: 'heart', text: t('Կարող է արագացնել սրտի զարկերը։', 'Может учащать сердцебиение.') },
  { group: 'antidiabetic', condition: 'kidney', text: t('Երիկամների հիվանդության դեպքում բժիշկը պետք է ստուգի չափը։', 'При болезни почек врач должен проверить дозу.') },
  { group: 'antiplatelet', condition: 'stomach', text: t('Ստամոքսի խոցի դեպքում՝ արյունահոսության վտանգ։ Հարցրեք բժշկին։', 'При язве — риск кровотечения. Спросите врача.') },
]

const shares = (a: Medicine, group: MedGroup) => a.groups.includes(group)

/** Warnings for two medicines taken together. */
export function interactionsBetween(a: Medicine, b: Medicine): Warning[] {
  if (a.id === b.id) return []
  const found: Warning[] = []
  for (const rule of interactionRules) {
    if ((shares(a, rule.a) && shares(b, rule.b)) || (shares(a, rule.b) && shares(b, rule.a))) found.push({ level: rule.level, text: rule.text })
  }
  return found
}

/** Personal warnings for one medicine: allergy, duplicates, combinations with own medicines, own illnesses. */
export function checkMedicine(medicine: Medicine, context: HealthContext): Warning[] {
  const warnings: Warning[] = []
  for (const allergyId of context.allergies) {
    const allergy = allergies.find(item => item.id === allergyId)
    if (allergy?.groups.some(group => shares(medicine, group))) {
      warnings.push({ level: 'high', text: t(`Ձեր ալերգիան՝ ${allergy.name.hy}։ Մի ընդունեք առանց բժշկի։`, `Ваша аллергия: ${allergy.name.ru}. Не принимайте без врача.`) })
    }
  }
  if (context.medicineIds.includes(medicine.id)) {
    warnings.push({ level: 'medium', text: t('Այս դեղն արդեն ձեր ցուցակում է։', 'Это лекарство уже есть в вашем списке.') })
  }
  for (const id of context.medicineIds) {
    const own = medicineById(id)
    if (!own || own.id === medicine.id) continue
    for (const warning of interactionsBetween(medicine, own)) {
      warnings.push({ level: warning.level, text: t(`Ձեր «${own.name.hy}» դեղի հետ․ ${warning.text.hy}`, `С вашим «${own.name.ru}»: ${warning.text.ru}`) })
    }
  }
  for (const rule of conditionRules) {
    if (shares(medicine, rule.group) && context.conditions.includes(rule.condition)) {
      const condition = conditions.find(item => item.id === rule.condition)!
      warnings.push({ level: 'medium', text: t(`${condition.name.hy}․ ${rule.text.hy}`, `${condition.name.ru}: ${rule.text.ru}`) })
    }
  }
  return warnings.sort((a, b) => (a.level === b.level ? 0 : a.level === 'high' ? -1 : 1))
}

/** Pairs among the person's own medicines that should be checked with a doctor. */
export function ownInteractions(context: HealthContext) {
  const own = context.medicineIds.map(medicineById).filter((item): item is Medicine => Boolean(item))
  const pairs: { a: Medicine; b: Medicine; warning: Warning }[] = []
  own.forEach((a, index) => own.slice(index + 1).forEach(b => interactionsBetween(a, b).forEach(warning => pairs.push({ a, b, warning }))))
  return pairs
}

export const normalize = (text: string) => text.toLowerCase().replace(/[՞՛՜«»"'.,:;!?()–—-]/gu, ' ').replace(/\s+/g, ' ').trim()

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]!
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]!
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = current
    }
  }
  return row[b.length]!
}

const allNames = (medicine: Medicine) => [medicine.name.hy, medicine.name.ru, medicine.id, ...medicine.aliases].map(normalize)

/** Search by Armenian, Russian, Latin or brand name, tolerating small spelling mistakes. Best matches first. */
export function searchMedicines(query: string) {
  const q = normalize(query)
  if (q.length < 2) return []
  const scored = medicines.map(medicine => {
    let score = Infinity
    for (const name of allNames(medicine)) {
      if (name.startsWith(q)) score = Math.min(score, 0)
      else if (name.includes(q)) score = Math.min(score, 1)
      else if (q.length >= 4) {
        const typo = distance(q, name.slice(0, q.length))
        if (typo <= (q.length >= 7 ? 2 : 1)) score = Math.min(score, 1 + typo)
      }
    }
    return { medicine, score }
  })
  return scored.filter(item => item.score < Infinity).sort((a, b) => a.score - b.score).map(item => item.medicine)
}

/** Medicines named anywhere inside a sentence ("can I take ibuprofen with aspirin?"). */
export function medicinesInText(text: string) {
  const words = normalize(text).split(' ')
  const sentence = ` ${normalize(text)} `
  return medicines.filter(medicine => allNames(medicine).some(name => {
    if (name.length >= 4 && sentence.includes(name.length > 6 ? name.slice(0, name.length - 2) : name)) return true
    return name.length >= 6 && words.some(word => word.length >= 5 && distance(word.slice(0, name.length), name) <= 1)
  }))
}

/** Signs that need an ambulance now, not a medicine. */
const redFlags: { words: RegExp; text: Text }[] = [
  { words: /կրծք(ի|ավանդակ)\S* ցավ|սիրտս ցավ|сердце болит|бол\S* в груди|давит в груди/iu,
    text: t('Կրծքավանդակի ցավը կարող է ինֆարկտ լինել։', 'Боль в груди может быть инфарктом.') },
  { words: /շնչահեղձ|չեմ կարող(անում)? շնչել|դժվար եմ շնչ|задыха|не могу дышать|тяжело дышать/iu,
    text: t('Շնչառության դժվարությունը վտանգավոր է։', 'Трудно дышать — это опасно.') },
  { words: /դեմք\S* ծռ|խոսքս|ձեռքս թուլ|մի կողմ\S* թուլ|инсульт|онемел|перекосил|речь нарушил/iu,
    text: t('Դեմքի ծռվածություն, խոսքի խանգարում կամ մի կողմի թուլություն՝ կարող է ինսուլտ լինել։', 'Перекос лица, нарушение речи или слабость с одной стороны — возможен инсульт.') },
  { words: /ուշագնաց|ուշաթափ|потерял\S* сознание|обморок/iu, text: t('Ուշագնացությունը պետք է անմիջապես ստուգել։', 'Обморок нужно срочно проверить.') },
  { words: /արյուն(ով)? փսխ|рвота с кровью|рвота кровью/iu, text: t('Արյունով փսխումը վտանգավոր է։', 'Рвота с кровью — это опасно.') },
]

export function redFlagIn(text: string) {
  return redFlags.find(flag => flag.words.test(text))?.text
}

export const emergencyAdvice = t('Անմիջապես զանգեք 103 կամ սեղմեք «Օգնություն»։ Մի սպասեք և ինքնուրույն դեղ մի ընդունեք։',
  'Сразу звоните 103 или нажмите «Помощь». Не ждите и не принимайте лекарства сами.')

export type SymptomId = 'headache' | 'fever' | 'cold' | 'heartburn' | 'pain' | 'sleep' | 'dizziness' | 'pressure'
export type SymptomGuide = { id: SymptomId; name: Text; words: RegExp; selfCare: Text[]; seeDoctor: Text[]; pharmacist: Text; personal: (context: HealthContext) => Text[] }

const takesGroup = (context: HealthContext, ...groups: MedGroup[]) => context.medicineIds.some(id => medicineById(id)?.groups.some(group => groups.includes(group)))
const bloodThinnerNote = (context: HealthContext) => takesGroup(context, 'anticoagulant', 'antiplatelet')
  ? [t('Դուք արյուն նոսրացնող եք ընդունում․ իբուպրոֆեն, դիկլոֆենակ կամ լրացուցիչ ասպիրին մի ընդունեք առանց բժշկի։', 'Вы принимаете средство, разжижающее кровь: ибупрофен, диклофенак или дополнительный аспирин — только с врачом.')] : []
const pressureNote = (context: HealthContext) => context.conditions.includes('hypertension')
  ? [t('Ձեր ճնշումը բարձր է լինում․ նախ չափեք ճնշումը։', 'У вас бывает высокое давление: сначала измерьте давление.')] : []

export const symptomGuides: SymptomGuide[] = [
  { id: 'headache', name: t('Գլխացավ', 'Головная боль'), words: /գլխացավ|գլուխս ցավ|головн\S* бол|болит голова/iu,
    selfCare: [t('Հանգստացեք լուռ, մութ սենյակում։', 'Отдохните в тихой тёмной комнате.'), t('Խմեք մեկ բաժակ ջուր։', 'Выпейте стакан воды.')],
    seeDoctor: [t('Հանկարծակի, կյանքում ամենաուժեղ գլխացավ՝ զանգեք 103։', 'Внезапная, самая сильная в жизни боль — звоните 103.'), t('Ճնշումը 180/110 կամ ավելի՝ զանգեք 103։', 'Давление 180/110 и выше — звоните 103.')],
    pharmacist: t('Դեղագործը հաճախ առաջարկում է պարացետամոլ․ ստուգեք ձեր զգուշացումները։', 'Фармацевт часто предлагает парацетамол — проверьте свои предупреждения.'),
    personal: context => [...pressureNote(context), ...bloodThinnerNote(context)] },
  { id: 'fever', name: t('Ջերմություն', 'Температура'), words: /ջերմ|տաքություն|температур|жар/iu,
    selfCare: [t('Շատ հեղուկ խմեք և հանգստացեք։', 'Пейте больше жидкости и отдыхайте.'), t('Չափեք ջերմությունը առավոտ և երեկո։', 'Измеряйте температуру утром и вечером.')],
    seeDoctor: [t('39.5° կամ ավելի, որը չի իջնում, շփոթվածություն կամ շնչառության դժվարություն՝ դիմեք բժշկի կամ 103։', '39,5° и выше, которая не снижается, спутанность или одышка — к врачу или 103.'), t('3 օրից ավելի՝ զանգեք ձեր բժշկին։', 'Дольше 3 дней — позвоните своему врачу.')],
    pharmacist: t('Դեղագործը հաճախ առաջարկում է պարացետամոլ։', 'Фармацевт часто предлагает парацетамол.'),
    personal: context => bloodThinnerNote(context) },
  { id: 'cold', name: t('Մրսածություն և հազ', 'Простуда и кашель'), words: /հազ|մրս|քթահոս|կոկորդ|кашель|кашля|простуд|насморк|горло/iu,
    selfCare: [t('Տաք թեյ մեղրով, շատ հեղուկ։', 'Тёплый чай с мёдом, больше жидкости.'), t('Օդափոխեք սենյակը։', 'Проветривайте комнату.')],
    seeDoctor: [t('Շնչահեղձություն կամ կրծքավանդակի ցավ՝ զանգեք 103։', 'Одышка или боль в груди — звоните 103.'), t('Ջերմություն 3 օրից ավելի՝ դիմեք բժշկի։', 'Температура дольше 3 дней — к врачу.')],
    pharmacist: t('Հարցրեք դեղագործին, թե որ միջոցն է հարմար ձեզ։', 'Спросите фармацевта, какое средство подойдёт именно вам.'),
    personal: context => context.conditions.includes('hypertension') || context.conditions.includes('heart')
      ? [t('Բարձր ճնշման կամ սրտի հիվանդության դեպքում մրսածության փոշիները (Theraflu, Coldrex) կարող են բարձրացնել ճնշումը։', 'При высоком давлении или болезни сердца порошки от простуды (Терафлю, Колдрекс) могут поднять давление.')] : [] },
  { id: 'heartburn', name: t('Այրոց', 'Изжога'), words: /այրոց|изжог/iu,
    selfCare: [t('Ուտեք քիչ-քիչ, մի պառկեք ուտելուց հետո 2–3 ժամ։', 'Ешьте понемногу, не ложитесь 2–3 часа после еды.')],
    seeDoctor: [t('Կրծքի ցավ, որը տարածվում է ձեռքին կամ ծնոտին՝ զանգեք 103 (կարող է սիրտը լինել)։', 'Боль в груди, отдающая в руку или челюсть, — звоните 103 (может быть сердце).'), t('Սև կղանք կամ արյունով փսխում՝ անմիջապես 103։', 'Чёрный стул или рвота с кровью — сразу 103.')],
    pharmacist: t('Դեղագործը կարող է առաջարկել այրոցի դեմ միջոց։', 'Фармацевт может предложить средство от изжоги.'),
    personal: () => [] },
  { id: 'pain', name: t('Հոդերի կամ մեջքի ցավ', 'Боль в суставах или спине'), words: /հոդ|ծունկ|մեջք|սուստավ|сустав|спин|колен|поясниц/iu,
    selfCare: [t('Տաք կամ սառը կոմպրես, թեթև շարժում։', 'Тёплый или холодный компресс, лёгкое движение.')],
    seeDoctor: [t('Ցավ ընկնելուց հետո, այտուց և կարմրություն կամ ոտքի թուլություն՝ դիմեք բժշկի։', 'Боль после падения, отёк с покраснением или слабость в ноге — к врачу.')],
    pharmacist: t('Ցավազրկող գելը հաճախ ավելի անվտանգ է, քան հաբը։ Հարցրեք դեղագործին։', 'Обезболивающий гель часто безопаснее таблеток. Спросите фармацевта.'),
    personal: context => [...bloodThinnerNote(context), ...(context.conditions.includes('hypertension') || context.conditions.includes('kidney')
      ? [t('Իբուպրոֆենի տիպի հաբերը կարող են բարձրացնել ճնշումը և վնասել երիկամները։', 'Таблетки типа ибупрофена могут поднимать давление и вредить почкам.')] : [])] },
  { id: 'sleep', name: t('Վատ քուն', 'Плохой сон'), words: /անքնություն|չեմ քնում|քունս|бессонниц|не могу спать|плохо сплю/iu,
    selfCare: [t('Քնեք և արթնացեք նույն ժամին։', 'Ложитесь и вставайте в одно время.'), t('Երեկոյան մի խմեք թեյ կամ սուրճ։', 'Вечером не пейте чай и кофе.')],
    seeDoctor: [t('Եթե վատ քունը տևում է շաբաթներ՝ խոսեք բժշկի հետ։', 'Если плохой сон длится неделями — поговорите с врачом.')],
    pharmacist: t('Քնաբերները և կորվալոլը մեծացնում են ընկնելու վտանգը․ նախ խոսեք բժշկի հետ։', 'Снотворные и корвалол повышают риск падений — сначала поговорите с врачом.'),
    personal: () => [] },
  { id: 'dizziness', name: t('Գլխապտույտ', 'Головокружение'), words: /գլխապտույտ|գլուխս պտտ|головокруж|кружится голова/iu,
    selfCare: [t('Անմիջապես նստեք կամ պառկեք։', 'Сразу сядьте или лягте.'), t('Չափեք ճնշումը և, եթե շաքարախտ ունեք, շաքարը։', 'Измерьте давление и, если есть диабет, сахар.')],
    seeDoctor: [t('Խոսքի կամ տեսողության խանգարում, մի կողմի թուլություն՝ զանգեք 103։', 'Нарушение речи или зрения, слабость с одной стороны — звоните 103.')],
    pharmacist: t('Ճնշման դեղերը կարող են գլխապտույտ առաջացնել․ ասեք ձեր բժշկին։', 'Лекарства от давления могут вызывать головокружение — скажите врачу.'),
    personal: context => takesGroup(context, 'ccb', 'raas', 'betablocker', 'diuretic') ? [t('Դուք ճնշման դեղ եք ընդունում․ վեր կացեք դանդաղ։', 'Вы принимаете лекарство от давления: вставайте медленно.')] : [] },
  { id: 'pressure', name: t('Բարձր ճնշում', 'Высокое давление'), words: /ճնշում\S* բարձր|բարձր ճնշ|давлени\S* высок|высокое давлен|давление поднял/iu,
    selfCare: [t('Նստեք հանգիստ 5 րոպե և նորից չափեք։', 'Посидите спокойно 5 минут и измерьте снова.')],
    seeDoctor: [t('180/110 կամ ավելի, կամ գլխացավ, կրծքի ցավ, տեսողության խանգարում՝ զանգեք 103։', '180/110 и выше или головная боль, боль в груди, нарушение зрения — звоните 103.')],
    pharmacist: t('Ինքնուրույն մի ավելացրեք ճնշման դեղը․ զանգեք բժշկին։', 'Не увеличивайте лекарство от давления сами — позвоните врачу.'),
    personal: () => [] },
]

export type AdvisorCard = { title: string; lines: string[]; tone: 'info' | 'warn' | 'urgent' }
export type AdvisorAnswer = { cards: AdvisorCard[]; spoken: string; understood: boolean }

/** Built-in answer that works without the AI model: red flags, medicine facts with personal warnings, symptom advice. */
export function offlineAnswer(question: string, context: HealthContext, language: Language): AdvisorAnswer {
  const cards: AdvisorCard[] = []
  const spoken: string[] = []
  const flag = redFlagIn(question)
  if (flag) {
    cards.push({ title: language === 'hy' ? 'Վտանգավոր նշան' : 'Опасный признак', lines: [flag[language], emergencyAdvice[language]], tone: 'urgent' })
    spoken.push(flag[language], emergencyAdvice[language])
  }
  const asksOwn = /իմ դեղ|դեղերս|мои лекарств|моих лекарств/iu.test(question)
  const mentioned = medicinesInText(question)
  const named = asksOwn ? [...new Map([...mentioned, ...context.medicineIds.map(medicineById).filter((item): item is Medicine => Boolean(item))].map(item => [item.id, item])).values()] : mentioned
  for (const medicine of named.slice(0, 4)) {
    const warnings = checkMedicine(medicine, { ...context, medicineIds: context.medicineIds.filter(id => id !== medicine.id) })
    cards.push({
      title: medicine.name[language],
      lines: [medicine.use[language], ...warnings.map(item => '⚠ ' + item.text[language]), ...medicine.cautions.map(item => item[language])],
      tone: warnings.length ? 'warn' : 'info',
    })
    spoken.push(`${medicine.name[language]}. ${medicine.use[language]}`, ...warnings.map(item => item.text[language]))
  }
  if (mentioned.length >= 2) {
    const pairs = mentioned.flatMap((a, index) => mentioned.slice(index + 1).map(b => ({ a, b, found: interactionsBetween(a, b) })))
    for (const pair of pairs) {
      const title = `${pair.a.name[language]} + ${pair.b.name[language]}`
      const lines = pair.found.length ? pair.found.map(item => '⚠ ' + item.text[language])
        : [language === 'hy' ? 'Այս ցուցակում վտանգավոր համակցություն չկա, բայց միասին խմելուց առաջ հարցրեք դեղագործին։' : 'В этом списке опасного сочетания нет, но перед совместным приёмом спросите фармацевта.']
      cards.push({ title, lines, tone: pair.found.length ? 'warn' : 'info' })
      spoken.push(title, ...lines.map(line => line.replace('⚠ ', '')))
    }
  }
  for (const guide of symptomGuides.filter(item => item.words.test(question)).slice(0, 2)) {
    const personal = guide.personal(context).map(item => '⚠ ' + item[language])
    cards.push({ title: guide.name[language], lines: [...personal, ...guide.selfCare.map(item => item[language]), guide.pharmacist[language], ...guide.seeDoctor.map(item => item[language])], tone: personal.length ? 'warn' : 'info' })
    spoken.push(guide.name[language], ...personal.map(line => line.replace('⚠ ', '')), ...guide.selfCare.map(item => item[language]), guide.pharmacist[language])
  }
  const understood = cards.length > 0
  if (!understood) {
    const text = language === 'hy'
      ? 'Այս հարցին ներկառուցված տեղեկատուն պատասխան չունի։ Հարցրեք դեղագործին կամ ձեր բժշկին։'
      : 'Во встроенном справочнике нет ответа на этот вопрос. Спросите фармацевта или своего врача.'
    cards.push({ title: language === 'hy' ? 'Չգտա' : 'Не нашла', lines: [text], tone: 'info' })
    spoken.push(text)
  }
  return { cards, spoken: spoken.join(' '), understood }
}
