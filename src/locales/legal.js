// Terms, Privacy and Contact texts. The business facts live here, once, so the three pages
// and the checkout notice cannot disagree.
export const FACTS = {
  refundDays: 7, // full refund when asked this many days (or more) before the event
  email: 'athensthroughtime@gmail.com',
  address: { el: 'Λεωνίδου 89, Αθήνα 104 35', en: 'Leonidou 89, Athens 104 35' },
  seller: 'AGILE ADVISORS ΜΟΝΟΠΡΟΣΩΠΗ Ι.Κ.Ε.',
  updated: { el: '16 Δεκεμβρίου 2026', en: '16 December 2026' },
}

const { refundDays: D, email: E, seller: S } = FACTS

export const legal = {
  el: {
    updatedLabel: 'Τελευταία ενημέρωση',
    terms: {
      title: 'Όροι και Προϋποθέσεις',
      sections: [
        { h: 'Ποιοι είμαστε', p: [`Το tickets.attlarp.gr είναι το σημείο πώλησης εισιτηρίων του Athens Through Time, ενός live action role-play (LARP) τύπου Vampire: The Masquerade. Η πώληση πραγματοποιείται από την ${S}. Στοιχεία επικοινωνίας: ${E}, ${FACTS.address.el}.`] },
        { h: 'Τι αγοράζεις', p: ['Αγοράζεις εισιτήρια συμμετοχής σε συγκεκριμένη εκδήλωση, με συγκεκριμένη ημερομηνία και τόπο, όπως φαίνονται στη σελίδα της εκδήλωσης. Η τιμή κάθε εισιτηρίου εμφανίζεται πριν την πληρωμή σε ευρώ.', 'Κάθε εισιτήριο έχει έναν μοναδικό κωδικό QR που επιτρέπει την είσοδο ενός ατόμου, μία φορά.'] },
        { h: 'Παραγγελία και πληρωμή', p: ['Η πληρωμή γίνεται με κάρτα μέσω της ασφαλούς σελίδας πληρωμών της Viva. Δεν βλέπουμε και δεν αποθηκεύουμε στοιχεία κάρτας.', 'Μόλις ξεκινήσεις παραγγελία κρατάμε τις θέσεις σου για 15 λεπτά. Αν η πληρωμή δεν ολοκληρωθεί μέσα σε αυτό το διάστημα, οι θέσεις ελευθερώνονται.', 'Όταν η πληρωμή επιβεβαιωθεί, στέλνουμε στο email που δήλωσες επιβεβαίωση παραγγελίας με τα εισιτήρια. Το ίδιο υλικό βρίσκεται πάντα στον σύνδεσμο της παραγγελίας σου. Το email αυτό είναι επιβεβαίωση παραγγελίας και όχι φορολογικό παραστατικό· η απόδειξη εκδίδεται χωριστά από την εταιρεία.'] },
        { h: 'Παράδοση', p: ['Τα εισιτήρια παραδίδονται ηλεκτρονικά, αμέσως μετά την επιβεβαίωση της πληρωμής, με email και στη σελίδα της παραγγελίας σου. Δεν αποστέλλεται υλικό προϊόν. Φύλαξε το email ή τον σύνδεσμο και δείξε τον κωδικό QR στην είσοδο.'] },
        { h: 'Επιστροφές και ακυρώσεις', p: [`Μπορείς να ζητήσεις πλήρη επιστροφή του ποσού αν το ζητήσεις γραπτώς στο ${E} τουλάχιστον ${D} ημέρες πριν από την ημερομηνία της εκδήλωσης. Η επιστροφή γίνεται στην κάρτα με την οποία πλήρωσες και το εισιτήριο παύει να ισχύει.`, `Αν το αίτημα γίνει λιγότερο από ${D} ημέρες πριν την εκδήλωση, δεν γίνεται επιστροφή.`, 'Αν ακυρώσουμε την εκδήλωση, επιστρέφουμε το πλήρες ποσό. Αν την αναβάλουμε, το εισιτήριό σου ισχύει για τη νέα ημερομηνία ή, αν δεν μπορείς να παραστείς, μπορείς να ζητήσεις επιστροφή.', 'Το δικαίωμα υπαναχώρησης 14 ημερών των διαδικτυακών αγορών δεν εφαρμόζεται σε εισιτήρια για εκδηλώσεις ψυχαγωγίας με συγκεκριμένη ημερομηνία. Τα δικαιώματά σου που προκύπτουν από τη νομοθεσία προστασίας του καταναλωτή δεν επηρεάζονται.'] },
        { h: 'Συμμετοχή στην εκδήλωση', p: ['Η συμμετοχή υπόκειται στους κανόνες της εκδήλωσης και στις οδηγίες της ομάδας διοργάνωσης. Μπορούμε να αρνηθούμε την είσοδο ή να απομακρύνουμε άτομο που παραβιάζει τους κανόνες ή θέτει σε κίνδυνο τους άλλους συμμετέχοντες, σύμφωνα με τους κανόνες που ισχύουν για την εκδήλωση.'] },
        { h: 'Προβλήματα με την παραγγελία', p: [`Αν χρεώθηκες και δεν έλαβες εισιτήρια, ή κάτι δεν λειτουργεί, γράψε μας στο ${E} με το όνομά σου και τον αριθμό παραγγελίας.`] },
        { h: 'Εφαρμοστέο δίκαιο', p: ['Για τους παρόντες όρους εφαρμόζεται το ελληνικό δίκαιο. Ως καταναλωτής μπορείς να απευθυνθείς και στην Ευρωπαϊκή Πλατφόρμα Επίλυσης Διαφορών (ec.europa.eu/consumers/odr) ή σε φορέα εξωδικαστικής επίλυσης διαφορών.'] },
      ],
    },
    privacy: {
      title: 'Πολιτική Απορρήτου',
      sections: [
        { h: 'Υπεύθυνος επεξεργασίας', p: [`Υπεύθυνος επεξεργασίας των δεδομένων σου είναι η ${S}, ${FACTS.address.el}. Επικοινωνία για θέματα προσωπικών δεδομένων: ${E}.`] },
        { h: 'Τι δεδομένα συλλέγουμε', p: ['Όνομα, email και προαιρετικά τηλέφωνο, που δίνεις στην παραγγελία. Τα στοιχεία της παραγγελίας (εκδήλωση, εισιτήρια, ποσό, ώρα πληρωμής, κωδικοί εισιτηρίων και αν χρησιμοποιήθηκαν στην είσοδο). Αν συνδεθείς με λογαριασμό portal, συνδέουμε την παραγγελία με τον λογαριασμό σου. Τεχνικά δεδομένα (διεύθυνση IP, browser) στα αρχεία καταγραφής του διακομιστή, για ασφάλεια και αντιμετώπιση προβλημάτων.', 'Δεν συλλέγουμε και δεν αποθηκεύουμε αριθμούς καρτών. Η πληρωμή γίνεται εξ ολοκλήρου στη σελίδα της Viva.'] },
        { h: 'Γιατί τα χρησιμοποιούμε', p: ['Για να εκτελέσουμε την παραγγελία σου: να κρατήσουμε θέσεις, να επιβεβαιώσουμε την πληρωμή, να σου στείλουμε τα εισιτήρια και να ελέγξουμε την είσοδο (νομική βάση: εκτέλεση σύμβασης). Για να τηρήσουμε φορολογικές και λογιστικές υποχρεώσεις (νομική υποχρέωση). Για την ασφάλεια της υπηρεσίας και την αποφυγή κατάχρησης (έννομο συμφέρον).', 'Δεν χρησιμοποιούμε τα στοιχεία σου για διαφημιστικά μηνύματα και δεν τα πουλάμε.'] },
        { h: 'Με ποιους τα μοιραζόμαστε', p: ['Με την Viva (Viva Payments), που επεξεργάζεται την πληρωμή. Με τον πάροχο φιλοξενίας και email της υπηρεσίας, για την αποθήκευση των δεδομένων και την αποστολή της επιβεβαίωσης. Με τον λογιστή και τα αρμόδια φορολογικά όργανα, όπου απαιτείται από τον νόμο. Δεν μεταβιβάζουμε δεδομένα σε άλλους για δικούς τους σκοπούς.'] },
        { h: 'Cookies και τοπική αποθήκευση', p: ['Το tickets.attlarp.gr δεν χρησιμοποιεί cookies διαφήμισης ή παρακολούθησης. Αν συνδεθείς με λογαριασμό portal, χρησιμοποιείται το cookie σύνδεσης που είναι απαραίτητο για να λειτουργεί η σύνδεση. Στον browser σου αποθηκεύονται η γλώσσα που διάλεξες και ο σύνδεσμος της τελευταίας παραγγελίας σου, ώστε να τη βρεις όταν επιστρέψεις από την πληρωμή.'] },
        { h: 'Πόσο καιρό τα φυλάσσουμε', p: ['Τα στοιχεία παραγγελιών φυλάσσονται όσο απαιτείται από τη φορολογική και λογιστική νομοθεσία, και όσο χρειάζεται για την εξυπηρέτηση αιτημάτων επιστροφής ή παραπόνων. Μετά τη λήξη αυτών των περιόδων διαγράφονται ή ανωνυμοποιούνται.'] },
        { h: 'Τα δικαιώματά σου', p: [`Μπορείς να ζητήσεις πρόσβαση, διόρθωση, διαγραφή, περιορισμό ή φορητότητα των δεδομένων σου, ή να αντιταχθείς στην επεξεργασία, γράφοντας στο ${E}. Ορισμένα δεδομένα δεν μπορούν να διαγραφούν όσο ο νόμος επιβάλλει τη φύλαξή τους. Έχεις επίσης δικαίωμα καταγγελίας στην Αρχή Προστασίας Δεδομένων Προσωπικού Χαρακτήρα (dpa.gr).`] },
      ],
    },
    contact: {
      title: 'Επικοινωνία',
      lead: 'Για ερωτήσεις, προβλήματα με παραγγελία ή αιτήματα επιστροφής, γράψε μας. Αναφέρε το όνομά σου και τον αριθμό της παραγγελίας.',
      emailLabel: 'Email', addressLabel: 'Διεύθυνση', sellerLabel: 'Πωλητής', refundTitle: 'Επιστροφές',
      refund: `Πλήρης επιστροφή αν ζητηθεί τουλάχιστον ${D} ημέρες πριν την εκδήλωση. Δες τους Όρους.`,
    },
  },

  en: {
    updatedLabel: 'Last updated',
    terms: {
      title: 'Terms and Conditions',
      sections: [
        { h: 'Who we are', p: [`tickets.attlarp.gr is the ticket shop of Athens Through Time, a Vampire: The Masquerade live action role-play (LARP). Tickets are sold by ${S}. Contact: ${E}, ${FACTS.address.en}.`] },
        { h: 'What you are buying', p: ['You are buying admission tickets to a specific event, on the date and at the place shown on the event page. The price of each ticket is shown in euros before you pay.', 'Each ticket has a unique QR code that admits one person, once.'] },
        { h: 'Ordering and payment', p: ['Payment is by card on the secure payment page of Viva. We never see or store your card details.', 'When you start an order we hold your seats for 15 minutes. If the payment is not completed in that time, the seats are released.', 'Once payment is confirmed we email an order confirmation with your tickets to the address you gave. The same tickets are always available at your order link. This email is an order confirmation, not a tax document; the receipt is issued separately by the company.'] },
        { h: 'Delivery', p: ['Tickets are delivered electronically, right after payment is confirmed, by email and on your order page. Nothing is shipped. Keep the email or the link and show the QR code at the door.'] },
        { h: 'Refunds and cancellations', p: [`You can get a full refund if you ask in writing at ${E} at least ${D} days before the date of the event. The refund goes back to the card you paid with and the ticket stops being valid.`, `A request made less than ${D} days before the event is not refunded.`, 'If we cancel the event we refund the full amount. If we postpone it, your ticket is valid for the new date or, if you cannot attend, you can ask for a refund.', 'The 14-day right of withdrawal that applies to many online purchases does not apply to tickets for leisure events on a specific date. Your rights under consumer protection law are not affected.'] },
        { h: 'Attending the event', p: ['Attendance is subject to the rules of the event and the instructions of the organising team. We may refuse entry to, or remove, anyone who breaks the rules or puts other participants at risk, according to the rules that apply to the event.'] },
        { h: 'Problems with your order', p: [`If you were charged and received no tickets, or something does not work, write to ${E} with your name and order number.`] },
        { h: 'Governing law', p: ['These terms are governed by Greek law. As a consumer you can also use the European Online Dispute Resolution platform (ec.europa.eu/consumers/odr) or an out-of-court dispute resolution body.'] },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      sections: [
        { h: 'Data controller', p: [`The controller of your data is ${S}, ${FACTS.address.en}. For privacy matters write to ${E}.`] },
        { h: 'What we collect', p: ['Your name, email and, optionally, phone number, as you give them in your order. The order itself (event, tickets, amount, time of payment, ticket codes and whether they were used at the door). If you log in with a portal account, we link the order to your account. Technical data (IP address, browser) in server logs, for security and troubleshooting.', 'We do not collect or store card numbers. Payment happens entirely on the Viva page.'] },
        { h: 'Why we use it', p: ['To carry out your order: hold seats, confirm payment, send your tickets and check entry (legal basis: performance of a contract). To meet tax and accounting obligations (legal obligation). To keep the service secure and prevent abuse (legitimate interest).', 'We do not use your details for marketing and we do not sell them.'] },
        { h: 'Who we share it with', p: ['Viva (Viva Payments), which processes the payment. The hosting and email provider of this service, to store the data and send the confirmation. Our accountant and the tax authorities, where the law requires it. We do not pass data to anyone else for their own purposes.'] },
        { h: 'Cookies and local storage', p: ['tickets.attlarp.gr uses no advertising or tracking cookies. If you log in with a portal account, the login cookie needed to keep you logged in is used. Your browser stores the language you chose and the link to your latest order, so you can find it when you come back from the payment page.'] },
        { h: 'How long we keep it', p: ['Order data is kept as long as tax and accounting law requires, and as long as needed to handle refund requests or complaints. After that it is deleted or anonymised.'] },
        { h: 'Your rights', p: [`You can ask for access to, correction, deletion, restriction or portability of your data, or object to its processing, by writing to ${E}. Some data cannot be deleted while the law requires us to keep it. You also have the right to complain to the Hellenic Data Protection Authority (dpa.gr).`] },
      ],
    },
    contact: {
      title: 'Contact',
      lead: 'For questions, problems with an order or refund requests, write to us. Include your name and order number.',
      emailLabel: 'Email', addressLabel: 'Address', sellerLabel: 'Seller', refundTitle: 'Refunds',
      refund: `Full refund if requested at least ${D} days before the event. See the Terms.`,
    },
  },
}
