/*
  Givani Bridal — düzenlenebilir metinlerin varsayılanları
  - kvkk: KVKK Aydınlatma Metni ({email} ve {address} site ayarlarından doldurulur)
  - svc : Hizmetler (Özel Prova, Tadilat, Aksesuar, Özel Paketleme) ve açıklamaları
  Yönetim panelinden değiştirilen metinler bunların yerine geçer.
*/
(function (data) {
  if (typeof module !== "undefined" && module.exports) module.exports = data;
  else window.GIVANI_TEXTS = data;
})({
  kvkk: {
    tr: {
      title: "KVKK Aydınlatma Metni",
      body: `Givani Bridal olarak kişisel verilerinizin güvenliğine önem veriyoruz. Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında veri sorumlusu sıfatıyla sizi bilgilendirmek amacıyla hazırlanmıştır.

## İşlenen kişisel veriler
Sitemizdeki randevu, iletişim ve iş başvurusu formları aracılığıyla paylaştığınız ad soyad, telefon numarası, e-posta adresi ve mesajınız; iş başvurularında ayrıca özgeçmişiniz ve başvuru formunda verdiğiniz bilgiler.

## İşleme amacı
Telefon numaranızı ve e-posta adresinizi yalnızca talebinize geri dönüş yapabilmek, randevunuzu planlamak ve teyit etmek için kullanırız. İş başvurusu bilgileri yalnızca başvurunuzun değerlendirilmesi ve size geri dönüş yapılması amacıyla işlenir. Verileriniz pazarlama, reklam veya toplu ileti gönderimi amacıyla kullanılmaz.

## Toplama yöntemi ve hukuki sebep
Verileriniz sitemizdeki formlar aracılığıyla elektronik ortamda toplanır. İşleme; talebinize yanıt verilmesi ve randevunuzun oluşturulması için KVKK m.5/2-c (bir sözleşmenin kurulmasıyla doğrudan ilgili olması) ve m.5/2-f (meşru menfaat) hukuki sebeplerine ve formlardaki onayınıza dayanır.

## Aktarım
Kişisel verileriniz pazarlama amacıyla üçüncü kişilerle paylaşılmaz. Veriler yalnızca sitenin barındırma ve veri saklama hizmetini sağlayan hizmet sağlayıcıların sunucularında saklanır; bu sunucular yurt dışında bulunabilir. Formu onaylayarak bu amaçla sınırlı olarak verilerinizin yurt dışındaki sunucularda saklanmasına açık rıza vermiş olursunuz.

## Saklama süresi
Verileriniz işleme amacının gerektirdiği süre boyunca saklanır; talebiniz sonuçlandıktan sonra makul süre içinde silinir.

## Haklarınız
KVKK m.11 uyarınca; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, silinmesini veya yok edilmesini isteme, bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.

## Başvuru
Taleplerinizi {email} adresine e-posta ile ya da {address} adresine yazılı olarak iletebilirsiniz. Başvurularınız en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.`
    },
    en: {
      title: "Personal Data Protection Notice (KVKK)",
      body: `At Givani Bridal we care about the security of your personal data. This notice is provided under Turkish Personal Data Protection Law No. 6698 ("KVKK") by Givani Bridal as data controller. The Turkish version of this notice prevails.

## Data we process
Your name, phone number, email address and message shared through the appointment, contact and job application forms on this site; for job applications, also your CV and the information in the application form.

## Purpose
We use your phone number and email address only to get back to you, and to plan and confirm your appointment. Job application data is processed only to evaluate your application and get back to you. Your data is never used for marketing, advertising or bulk messaging.

## Collection and legal basis
Your data is collected electronically through the forms on this site, on the legal grounds of KVKK Art. 5/2-c (directly related to establishing a contract) and Art. 5/2-f (legitimate interest), and your consent given in the forms.

## Transfers
Your personal data is not shared with third parties for marketing. It is stored only on the servers of our hosting and data storage providers, which may be located abroad. By submitting a form you explicitly consent to your data being stored on such servers for this limited purpose.

## Retention
Your data is kept only as long as needed for the purpose and deleted within a reasonable time after your request is completed.

## Your rights
Under KVKK Art. 11 you may learn whether your data is processed, request information about it, learn the purpose and whether it is used accordingly, know the third parties it is transferred to, request correction, deletion or destruction, request that these be notified to third parties, object to results arising solely from automated analysis, and claim compensation for damage caused by unlawful processing.

## Contact
Send your requests by email to {email} or in writing to {address}. Requests are answered free of charge within 30 days at the latest.`
    }
  },
  svc: {
    tr: [
      { key: "fitting", title: "Özel Prova", text: "Gelinlik denemesi ve özel dikim provaları atölyemizde, size ayrılmış zamanda yapılır. Tasarımcımız provada gelinliğin duruşunu, oturuşunu ve detaylarını sizinle birlikte değerlendirir; gerekli düzenlemeler bir sonraki provaya kadar tamamlanır.\n\nProva için randevu almanız yeterli. Dilerseniz yanınızda bir yakınınızı da getirebilirsiniz." },
      { key: "alteration", title: "Tadilat", text: "Gelinliğinizin boyu, beden ölçüleri, askı ve kol detayları gibi düzenlemeleri atölyemizde yapıyoruz. Tadilat, gelinliğin kumaşına ve işçiliğine uygun şekilde, tasarımcının gözetiminde gerçekleştirilir.\n\nTadilat süresi yapılacak işe göre değişir; provada birlikte planlarız." },
      { key: "accessories", title: "Aksesuar", text: "Duvak, taç, eldiven ve benzeri tamamlayıcı aksesuarların seçiminde, gelinliğinizin modeline ve düğün konseptinize uygun önerilerde bulunuyoruz.\n\nAksesuarları provada gelinliğinizle birlikte deneyerek karar verebilirsiniz." },
      { key: "packaging", title: "Özel Paketleme", text: "Hazır olan gelinliğiniz, kumaşı ve işlemeleri zarar görmeyecek şekilde özenle hazırlanır ve size teslim edilir.\n\nTeslim günü ve şekliyle ilgili sorularınız için bize WhatsApp'tan yazabilirsiniz." }
    ],
    en: [
      { key: "fitting", title: "Private Fitting", text: "Try-ons and made-to-measure fittings take place at our atelier in time reserved just for you. Our designer reviews the fit, drape and details of the gown with you, and any adjustments are completed by the next fitting.\n\nSimply book an appointment. You are welcome to bring someone close to you." },
      { key: "alteration", title: "Alterations", text: "We handle adjustments such as length, sizing, straps and sleeve details at our atelier, carried out to suit the fabric and craftsmanship of the gown, under the designer's supervision.\n\nThe time needed depends on the work; we plan it together at your fitting." },
      { key: "accessories", title: "Accessories", text: "We help you choose veils, tiaras, gloves and other finishing touches that suit your gown and wedding concept.\n\nYou can try accessories together with your gown at your fitting before deciding." },
      { key: "packaging", title: "Gift Packaging", text: "Your finished gown is carefully prepared so that its fabric and embellishments are protected, and handed over to you.\n\nFor questions about delivery, message us on WhatsApp." }
    ],
    ar: [
      { key: "fitting", title: "بروفة خاصة", text: "تتم تجربة الفساتين وبروفات التفصيل في مشغلنا في وقت مخصص لك. تراجع المصممة معك مقاس الفستان وانسيابه وتفاصيله، وتُنجز التعديلات اللازمة قبل البروفة التالية.\n\nيكفي أن تحجزي موعدًا، ويمكنك إحضار شخص مقرب منك." },
      { key: "alteration", title: "تعديلات", text: "نجري في مشغلنا تعديلات الطول والمقاسات والحمالات والأكمام بما يناسب قماش الفستان وعمله اليدوي، وتحت إشراف المصممة.\n\nتختلف المدة حسب العمل المطلوب، ونخطط لها معك في البروفة." },
      { key: "accessories", title: "إكسسوارات", text: "نساعدك في اختيار الطرحة والتاج والقفازات وغيرها من اللمسات المكملة بما يناسب فستانك ومفهوم حفلك.\n\nيمكنك تجربة الإكسسوارات مع فستانك في البروفة قبل أن تقرري." },
      { key: "packaging", title: "تغليف خاص", text: "يُجهَّز فستانك الجاهز بعناية تحمي القماش والتطريز، ثم يُسلَّم إليك.\n\nلأي سؤال عن التسليم، راسلينا على واتساب." }
    ],
    fr: [
      { key: "fitting", title: "Essayage privé", text: "Les essayages et les essayages sur mesure ont lieu à l'atelier, sur un créneau qui vous est réservé. La créatrice vérifie avec vous la tenue, le tombé et les détails de la robe ; les ajustements sont réalisés avant l'essayage suivant.\n\nIl suffit de prendre rendez-vous. Vous pouvez venir accompagnée." },
      { key: "alteration", title: "Retouches", text: "Nous réalisons à l'atelier les retouches de longueur, de taille, de bretelles et de manches, dans le respect du tissu et du travail de la robe, sous l'œil de la créatrice.\n\nLe délai dépend des travaux ; nous le planifions ensemble lors de l'essayage." },
      { key: "accessories", title: "Accessoires", text: "Nous vous aidons à choisir voile, diadème, gants et autres finitions assortis à votre robe et à votre mariage.\n\nVous pouvez les essayer avec votre robe lors de l'essayage." },
      { key: "packaging", title: "Emballage soigné", text: "Votre robe terminée est préparée avec soin pour protéger le tissu et les broderies, puis vous est remise.\n\nPour toute question sur la remise, écrivez-nous sur WhatsApp." }
    ],
    de: [
      { key: "fitting", title: "Private Anprobe", text: "Anproben und Maßanproben finden in unserem Atelier zu einer nur für Sie reservierten Zeit statt. Die Designerin prüft mit Ihnen Sitz, Fall und Details des Kleides; Änderungen werden bis zur nächsten Anprobe umgesetzt.\n\nBuchen Sie einfach einen Termin. Gern können Sie eine Begleitung mitbringen." },
      { key: "alteration", title: "Änderungen", text: "Länge, Größe, Träger und Ärmel passen wir in unserem Atelier an – abgestimmt auf Stoff und Verarbeitung des Kleides, unter Aufsicht der Designerin.\n\nDie Dauer hängt vom Aufwand ab; wir planen sie gemeinsam bei der Anprobe." },
      { key: "accessories", title: "Accessoires", text: "Wir beraten Sie bei Schleier, Diadem, Handschuhen und weiteren Details, passend zu Ihrem Kleid und Ihrem Hochzeitsstil.\n\nSie können die Accessoires bei der Anprobe zusammen mit dem Kleid ausprobieren." },
      { key: "packaging", title: "Besondere Verpackung", text: "Ihr fertiges Kleid wird sorgfältig vorbereitet, damit Stoff und Verzierungen geschützt sind, und Ihnen übergeben.\n\nFragen zur Übergabe beantworten wir gern auf WhatsApp." }
    ],
    ru: [
      { key: "fitting", title: "Индивидуальная примерка", text: "Примерки и примерки при индивидуальном пошиве проходят в нашем ателье в специально отведённое для вас время. Дизайнер вместе с вами оценивает посадку, силуэт и детали платья; доработки выполняются к следующей примерке.\n\nДостаточно записаться. Вы можете прийти с близким человеком." },
      { key: "alteration", title: "Подгонка", text: "В ателье мы подгоняем длину, размер, бретели и рукава с учётом ткани и отделки платья под контролем дизайнера.\n\nСрок зависит от объёма работ — мы планируем его вместе на примерке." },
      { key: "accessories", title: "Аксессуары", text: "Поможем подобрать фату, диадему, перчатки и другие детали в тон платью и стилю свадьбы.\n\nАксессуары можно примерить вместе с платьем на примерке." },
      { key: "packaging", title: "Особая упаковка", text: "Готовое платье бережно подготавливается, чтобы ткань и отделка были защищены, и передаётся вам.\n\nПо вопросам выдачи пишите нам в WhatsApp." }
    ]
  }
});
