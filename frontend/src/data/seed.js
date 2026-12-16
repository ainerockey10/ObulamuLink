// Deterministic Phase 1 seed data for the local MVP data layer.
// All identifiers are fictional. No real patient data is used.

const today = new Date();
const isoDate = (offsetDays = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const atTime = (time, offsetDays = 0) => `${isoDate(offsetDays)}T${time}:00`;

export const facility = {
  id: 'fac_nakawa',
  name: 'Nakawa Health Centre IV',
  department: 'Outpatient Department (OPD)',
  district: 'Nakawa, Kampala',
  code: 'HCIV-NKW-OPD',
};

export const specialties = [
  'General Medicine',
  'Pediatrics',
  'Obstetrics & Gynaecology',
  'Orthopaedics',
];

export const users = [
  { id: 'u_patient', name: 'Patient Portal', role: 'Patient', facilityId: facility.id, patientId: 'pat_nakato' },
  { id: 'u_reception', name: 'Sarah Nanteza', role: 'Receptionist', facilityId: facility.id },
  { id: 'u_nurse', name: 'Hellen Kobusingye', role: 'Triage Nurse', facilityId: facility.id },
  { id: 'u_doctor1', name: 'Dr. Peter Ssempa', role: 'Doctor', specialty: 'General Medicine', councilNo: 'MD-UG-1042', facilityId: facility.id },
  { id: 'u_doctor2', name: 'Dr. Joan Nakimuli', role: 'Doctor', specialty: 'Pediatrics', councilNo: 'MD-UG-1187', facilityId: facility.id },
  { id: 'u_pharmacist', name: 'Daniel Mugisha', role: 'Pharmacist', facilityId: facility.id },
  { id: 'u_admin', name: 'Grace Atugonza', role: 'Administrator', facilityId: facility.id },
];

export const dutyRosters = [
  { id: 'roster_1', staffId: 'u_doctor1', specialty: 'General Medicine', date: isoDate(0), start: '08:00', end: '13:00', capacity: 12 },
  { id: 'roster_2', staffId: 'u_doctor2', specialty: 'Pediatrics', date: isoDate(0), start: '08:00', end: '12:00', capacity: 10 },
  { id: 'roster_3', staffId: 'u_doctor1', specialty: 'General Medicine', date: isoDate(1), start: '08:00', end: '13:00', capacity: 12 },
  { id: 'roster_4', staffId: 'u_doctor2', specialty: 'Pediatrics', date: isoDate(1), start: '08:00', end: '12:00', capacity: 10 },
];

export const patients = [
  {
    id: 'pat_nakato', nin: 'CM449182037', ninStatus: 'Unverified',
    name: 'Nakato Maria', dob: '1988-04-12', sex: 'Female',
    phone: '+256 772 451 908', address: 'Nakawa Division, Kampala',
    allergies: 'Penicillin (rash)', nextOfKin: 'Ssempa Peter — +256 705 112 334',
    tempId: null, createdAt: atTime('07:52'), createdBy: 'u_reception',
  },
  {
    id: 'pat_okello', nin: null, ninStatus: 'Temporary-ID',
    name: 'Okello John', dob: '1992-11-03', sex: 'Male',
    phone: '+256 703 229 771', address: 'Kawempe, Kampala',
    allergies: 'None known', nextOfKin: 'Achieng Mary — +256 782 900 112',
    tempId: 'TID-NKW-2401', createdAt: atTime('08:10'), createdBy: 'u_reception',
  },
  {
    id: 'pat_achieng', nin: 'CM774201986', ninStatus: 'Unverified',
    name: 'Achieng Sarah', dob: '1976-02-19', sex: 'Female',
    phone: '+256 775 630 214', address: 'Kisenyi, Kampala',
    allergies: 'Sulfonamides', nextOfKin: 'Owori James — +256 712 448 900',
    tempId: null, createdAt: atTime('07:40'), createdBy: 'u_reception',
  },
  {
    id: 'pat_muwanga', nin: null, ninStatus: 'Temporary-ID',
    name: 'Muwanga David', dob: '2016-08-24', sex: 'Male',
    phone: '+256 782 004 551', address: 'Nakawa, Kampala',
    allergies: 'None known', nextOfKin: 'Nabirye Anne (mother) — +256 782 004 551',
    tempId: 'TID-NKW-2402', createdAt: atTime('08:31'), createdBy: 'u_reception',
  },
  {
    id: 'pat_kobusingye', nin: 'CM550993817', ninStatus: 'Unverified',
    name: 'Kobusingye Peace', dob: '1995-06-30', sex: 'Female',
    phone: '+256 700 881 220', address: 'Bweyogerere, Wakiso',
    allergies: 'None known', nextOfKin: 'Tumusiime Brian — +256 773 220 118',
    tempId: null, createdAt: atTime('08:44'), createdBy: 'u_reception',
  },
];

export const consents = [
  {
    id: 'cons_1', patientId: 'pat_nakato', scope: 'Enrolled-Network',
    authorisedFacilities: ['fac_nakawa', 'fac_kisenyi'],
    capturedAt: atTime('07:54'), capturedBy: 'u_reception',
    signatureIndicator: 'Signature captured on tablet', revocationAt: null,
  },
  {
    id: 'cons_2', patientId: 'pat_okello', scope: 'Internal-Facility-Only',
    authorisedFacilities: ['fac_nakawa'],
    capturedAt: atTime('08:12'), capturedBy: 'u_reception',
    signatureIndicator: 'Thumbprint (assisted)', revocationAt: null,
  },
  {
    id: 'cons_3', patientId: 'pat_achieng', scope: 'Referral-Specific',
    authorisedFacilities: ['fac_nakawa', 'fac_mulago'],
    capturedAt: atTime('07:42'), capturedBy: 'u_reception',
    signatureIndicator: 'Signature captured on tablet', revocationAt: null,
  },
];

export const appointments = [
  { id: 'appt_1', patientId: 'pat_nakato', clinicianId: 'u_doctor1', specialty: 'General Medicine', date: isoDate(0), time: '09:00', status: 'In-Consultation', smsStatus: 'Delivered', checkInAt: atTime('08:55'), createdAt: atTime('07:53') },
  { id: 'appt_2', patientId: 'pat_okello', clinicianId: 'u_doctor2', specialty: 'Pediatrics', date: isoDate(0), time: '09:30', status: 'Checked-In', smsStatus: 'Delivered', checkInAt: atTime('08:48'), createdAt: atTime('08:11') },
  { id: 'appt_3', patientId: 'pat_achieng', clinicianId: 'u_doctor1', specialty: 'General Medicine', date: isoDate(0), time: '10:00', status: 'Waiting', smsStatus: 'Delivered', checkInAt: atTime('09:02'), createdAt: atTime('07:41') },
  { id: 'appt_4', patientId: 'pat_muwanga', clinicianId: 'u_doctor2', specialty: 'Pediatrics', date: isoDate(0), time: '10:30', status: 'Booked', smsStatus: 'Sent', checkInAt: null, createdAt: atTime('08:32') },
  { id: 'appt_5', patientId: 'pat_kobusingye', clinicianId: 'u_doctor1', specialty: 'General Medicine', date: isoDate(0), time: '11:00', status: 'Booked', smsStatus: 'Sent', checkInAt: null, createdAt: atTime('08:45') },
  { id: 'appt_6', patientId: 'pat_nakato', clinicianId: 'u_doctor1', specialty: 'General Medicine', date: isoDate(3), time: '09:30', status: 'Booked', smsStatus: 'Pending', checkInAt: null, createdAt: atTime('08:02') },
];

export const queueTickets = [
  { id: 'qt_1', appointmentId: 'appt_1', patientId: 'pat_nakato', token: 'A012', department: 'General Medicine', status: 'In-Consultation', createdAt: atTime('08:55'), calledAt: atTime('09:00') },
  { id: 'qt_2', appointmentId: 'appt_2', patientId: 'pat_okello', token: 'B007', department: 'Pediatrics', status: 'Waiting', createdAt: atTime('08:48'), calledAt: null },
  { id: 'qt_3', appointmentId: 'appt_3', patientId: 'pat_achieng', token: 'A013', department: 'General Medicine', status: 'Waiting', createdAt: atTime('09:02'), calledAt: null },
];

export const encounters = [
  {
    id: 'enc_1', patientId: 'pat_nakato', appointmentId: 'appt_1', clinicianId: 'u_doctor1',
    checkInAt: atTime('08:55'),
    vitals: { temperature: 38.4, bpSystolic: 118, bpDiastolic: 76, pulse: 92, spo2: 98, weight: 64 },
    symptoms: 'Fever, headache and body weakness for 3 days.',
    urgency: 'Priority', urgencyReason: 'Sustained fever with dehydration risk',
    triageBy: 'u_nurse', triageAt: atTime('08:58'),
    soap: {
      subjective: '3-day history of fever, frontal headache, myalgia. Reports reduced appetite.',
      objective: 'Temp 38.4°C, BP 118/76, HR 92, SpO₂ 98%, Wt 64kg. No meningeal signs.',
      assessment: 'Malaria likely; typhoid to consider.',
      plan: 'Malaria RDT + CBC. Paracetamol 500mg PRN. Review in 48h.',
    },
    diagnosis: ['Malaria (suspected)'],
    status: 'Draft', signedAt: null, createdAt: atTime('09:01'),
  },
  {
    id: 'enc_0', patientId: 'pat_nakato', appointmentId: null, clinicianId: 'u_doctor1',
    checkInAt: atTime('14:10', -46),
    vitals: { temperature: 36.8, bpSystolic: 122, bpDiastolic: 80, pulse: 74, spo2: 99, weight: 63 },
    symptoms: 'Routine review.',
    urgency: 'Routine', urgencyReason: 'Stable follow-up',
    triageBy: 'u_nurse', triageAt: atTime('14:12', -46),
    soap: {
      subjective: 'Previously treated for UTI, now asymptomatic.',
      objective: 'Vitals within normal limits.',
      assessment: 'Resolved UTI.',
      plan: 'No further medication. Return if symptoms recur.',
    },
    diagnosis: ['Urinary tract infection (resolved)'],
    status: 'Signed', signedAt: atTime('14:30', -46), createdAt: atTime('14:15', -46),
  },
];

export const labOrders = [
  { id: 'lab_1', encounterId: 'enc_1', patientId: 'pat_nakato', testCode: 'Malaria RDT', status: 'Ordered', requestedBy: 'u_doctor1', result: null, referenceRange: 'Negative', verifiedBy: null, verifiedAt: null, createdAt: atTime('09:03') },
  { id: 'lab_2', encounterId: 'enc_1', patientId: 'pat_nakato', testCode: 'Complete Blood Count', status: 'Result Available', requestedBy: 'u_doctor1', result: 'Hb 11.2 g/dL; WBC 6.8 ×10⁹/L', referenceRange: 'Hb 12–16 g/dL', verifiedBy: 'u_labtech', verifiedAt: atTime('09:20'), createdAt: atTime('09:03') },
];

export const prescriptions = [
  {
    id: 'rx_1', encounterId: 'enc_1', patientId: 'pat_nakato', prescriberId: 'u_doctor1',
    items: [
      { generic: 'Paracetamol', brand: 'Panadol', strength: '500mg', form: 'Tablet', dose: '1 tablet', frequency: 'Every 6 hours', duration: '5 days' },
      { generic: 'Artemether/Lumefantrine', brand: 'Coartem', strength: '20/120mg', form: 'Tablet', dose: '4 tablets BD', frequency: 'Twice daily', duration: '3 days' },
    ],
    safetyNotes: ['Allergy check: no conflict with documented penicillin rash.'],
    targetPharmacy: 'On-site dispensary', status: 'Pending',
    dispensedAt: null, dispensedBy: null, createdAt: atTime('09:04'),
  },
];

export const medicineListings = [
  { id: 'med_1', pharmacy: 'Nakawa Community Pharmacy', ndaCode: 'NDA-REG-2019-4481', generic: 'Paracetamol', brand: 'Panadol', strength: '500mg', form: 'Tablet', package: 'Pack of 20', stock: 140, priceUgx: 6000, wholesaleUgx: 4200, submittedAt: atTime('08:15'), verified: true },
  { id: 'med_2', pharmacy: 'Kisenyi Chemists Ltd', ndaCode: 'NDA-REG-2020-1120', generic: 'Paracetamol', brand: 'Panadol', strength: '500mg', form: 'Tablet', package: 'Pack of 20', stock: 62, priceUgx: 5500, wholesaleUgx: 4200, submittedAt: atTime('07:58'), verified: true },
  { id: 'med_3', pharmacy: 'Nakawa Community Pharmacy', ndaCode: 'NDA-REG-2021-7731', generic: 'Paracetamol', brand: 'Generic', strength: '500mg', form: 'Tablet', package: 'Pack of 20', stock: 300, priceUgx: 3500, wholesaleUgx: 2400, submittedAt: atTime('08:15'), verified: true },
  { id: 'med_4', pharmacy: 'Bweyogerere Pharmacy', ndaCode: 'NDA-REG-2018-2210', generic: 'Amoxicillin', brand: 'Amoxil', strength: '500mg', form: 'Capsule', package: 'Pack of 21', stock: 45, priceUgx: 12000, wholesaleUgx: 9000, submittedAt: atTime('08:02'), verified: true },
  { id: 'med_5', pharmacy: 'Old Stockchem', ndaCode: 'NDA-REG-2017-0091', generic: 'Paracetamol', brand: 'Panadol', strength: '500mg', form: 'Tablet', package: 'Pack of 20', stock: 10, priceUgx: 4800, wholesaleUgx: 4200, submittedAt: new Date(Date.now() - 12 * 86_400_000).toISOString(), verified: true },
];

export const auditLogs = [
  { id: 'aud_1', at: atTime('07:52'), actor: 'u_reception', role: 'Receptionist', operation: 'INSERT', entity: 'Patient', recordId: 'pat_nakato', detail: 'Patient registered (Unverified NIN)', ip: '192.168.1.24', device: 'Front-desk terminal' },
  { id: 'aud_2', at: atTime('07:54'), actor: 'u_reception', role: 'Receptionist', operation: 'INSERT', entity: 'Consent', recordId: 'cons_1', detail: 'Enrolled-Network consent captured', ip: '192.168.1.24', device: 'Front-desk terminal' },
  { id: 'aud_3', at: atTime('08:58'), actor: 'u_nurse', role: 'Triage Nurse', operation: 'INSERT', entity: 'Encounter', recordId: 'enc_1', detail: 'Vitals recorded; urgency = Priority', ip: '192.168.1.31', device: 'Triage tablet' },
];

export const smsMessages = [
  { id: 'sms_1', to: '+256 772 451 908', message: 'ObulamuLink: Your appointment is tomorrow at 09:00, General Medicine. Please arrive 15 minutes early.', status: 'Delivered', createdAt: atTime('08:00', -1) },
  { id: 'sms_2', to: '+256 703 229 771', message: 'ObulamuLink: Your appointment today at 09:30, Pediatrics.', status: 'Delivered', createdAt: atTime('07:30') },
];

export const seedState = {
  currentUser: null,
  facility,
  specialties,
  users,
  dutyRosters,
  patients,
  consents,
  appointments,
  queueTickets,
  encounters,
  labOrders,
  prescriptions,
  medicineListings,
  auditLogs,
  smsMessages,
  online: true,
  lastSync: atTime('09:05'),
  toasts: [],
};
