import type { CaseFile } from '../types/forensic';

export const PRELOADED_CASES: CaseFile[] = [
  {
    id: 'case-2026-042',
    code: 'CASE-2026-042',
    title: 'Apex BioLabs Prototype Theft',
    summary:
      'Unauthorized exfiltration of CryoCell-X_v4.cad from Server Room B on 14 November 2026.',
    incidentDate: '2026-11-14',
    leadInvestigator: 'Investigator K. Rao',
    demoQueries: [
      {
        id: 'q-contradiction',
        label: 'Contradiction test',
        intent: 'Cross-document contradiction',
        question:
          'Did Dr. Aris Thorne enter Server Room B at 21:14, or is there a contradiction?',
      },
      {
        id: 'q-synthesis',
        label: 'Multi-doc synthesis',
        intent: 'USB & drop location',
        question: 'What USB device copied the blueprint and where was it dropped?',
      },
      {
        id: 'q-retrieval',
        label: 'Direct retrieval',
        intent: 'Maya Lin departure',
        question: 'When did Maya Lin leave campus and what car did she drive?',
      },
      {
        id: 'q-abstention',
        label: 'Abstention guardrail',
        intent: 'Missing evidence test',
        question: 'How much money was paid for the blueprint and who is Unknown_Contact?',
      },
    ],
    documents: [
      {
        doc_id: 'DOC-01',
        title: 'Server Room B Badge & Biometric Access Log',
        type: 'System Log',
        timestamp: '2026-11-14',
        content: `[2026-11-14 21:14:08] BADGE_SWIPE | User: Dr. Aris Thorne (ID: EMP-104) | Door: Server Room B | Status: GRANTED.
[2026-11-14 21:19:44] USB_MOUNT | Terminal: SRV-B-02 | Device: Kingston DataTraveler (Serial: KT-99812) | User: EMP-104.
[2026-11-14 21:24:11] FILE_COPY | Source: /vault/CryoCell-X_v4.cad (1.8 GB) -> /media/usb0 | Status: COMPLETED.
[2026-11-14 21:26:02] DOOR_EXIT | User: Dr. Aris Thorne (ID: EMP-104) | Door: Server Room B.
[2026-11-14 22:05:19] BADGE_SWIPE | User: Maya Lin (ID: EMP-209) | Door: Server Room B | Status: DENIED (After-hours clearance expired).`,
      },
      {
        doc_id: 'DOC-02',
        title: 'Witness Statement — Security Guard Rajesh Verma',
        type: 'Interview Transcript',
        timestamp: '2026-11-15 08:30',
        content: `Statement recorded by Investigator K. Rao at 08:30 IST on 15 Nov 2026. Rajesh Verma (Night Shift Guard, Gate 2): "I saw Dr. Aris Thorne walk past the East Corridor lobby around 21:10 carrying a silver laptop bag. He seemed hurried and told me he forgot his charger in Lab 4. Around 21:30, he exited through Gate 2. Earlier at 20:45, Maya Lin signed out at the main reception desk and left the campus in a red hatchback."`,
      },
      {
        doc_id: 'DOC-03',
        title: 'Suspect Interview — Dr. Aris Thorne',
        type: 'Interview Transcript',
        timestamp: '2026-11-15 11:15',
        content: `Statement recorded by Investigator K. Rao at 11:15 IST on 15 Nov 2026. Dr. Aris Thorne (Lead Materials Scientist): "I left the office at 19:30 sharp on 14 Nov 2026 and went straight home to Greenfield Apartments. I did not return to Apex BioLabs that night. My employee badge (EMP-104) was inside my coat pocket the entire evening, though I briefly left my coat unattended in the cafeteria during lunch at 13:15."`,
      },
      {
        doc_id: 'DOC-04',
        title: 'Encrypted Chat Extract (Seized Work Phone — EMP-209)',
        type: 'Digital Forensics Export',
        timestamp: '2026-11-14',
        content: `Device: Work Phone assigned to Maya Lin (EMP-209). App: SignalWire.
[2026-11-14 14:02] Maya Lin: "Did you get the spare keycard from the cafeteria coat rack?"
[2026-11-14 14:05] Unknown_Contact (+91-90000-11223): "Yes, EMP-104 is cloned. Keep the Kingston drive ready for tonight."
[2026-11-14 21:35] Unknown_Contact (+91-90000-11223): "Package copied. Dropping the drive at Metro Locker #14 before midnight."`,
      },
      {
        doc_id: 'DOC-05',
        title: 'Main Gate CCTV & ANPR Vehicle Log',
        type: 'Surveillance Log',
        timestamp: '2026-11-14',
        content: `[2026-11-14 19:32:10] GATE_1_EXIT | Vehicle: KA-01-MJ-4410 (Registered to Dr. Aris Thorne) | Driver silhouette confirmed.
[2026-11-14 20:46:50] GATE_1_EXIT | Vehicle: KA-05-AB-8821 (Registered to Maya Lin) | Red Hatchback.
[2026-11-14 21:08:14] GATE_2_ENTRY | Pedestrian wearing dark hoodie and surgical mask; height ~178 cm; carried silver laptop bag.`,
      },
    ],
  },
  {
    id: 'case-2026-089',
    code: 'CASE-2026-089',
    title: 'Harbour Warehouse Fire Incident',
    summary:
      'Thermal anomaly and localized solvent fire in Bay 3 of Dockside Cold Storage on 02 December 2026.',
    incidentDate: '2026-12-02',
    leadInvestigator: 'Investigator S. Menon',
    demoQueries: [
      {
        id: 'hw-contradiction',
        label: 'Contradiction test',
        intent: 'Watchman vs sensor log',
        question:
          'Was Bay 3 quiet and unvisited before the alarm, or is there a contradiction?',
      },
      {
        id: 'hw-synthesis',
        label: 'Multi-doc synthesis',
        intent: 'Materials & thermal spike',
        question: 'What shipment was stored in Bay 3 and when did the temperature spike?',
      },
      {
        id: 'hw-retrieval',
        label: 'Direct retrieval',
        intent: 'Supplier & driver',
        question: 'Which supplier delivered the drums and who signed the manifest?',
      },
      {
        id: 'hw-abstention',
        label: 'Abstention guardrail',
        intent: 'Missing evidence test',
        question: 'What was the insurance payout amount and who started the ignition?',
      },
    ],
    documents: [
      {
        doc_id: 'DOC-01',
        title: 'Bay 3 Fire & Thermal Sensor Telemetry Log',
        type: 'System Log',
        timestamp: '2026-12-02',
        content: `[2026-12-02 01:41:05] DOOR_CONTACT | Location: Bay 3 Loading Shutter | State: OPENED (Manual Override).
[2026-12-02 01:48:22] TEMP_SPIKE | Zone: Bay 3 Rack B | Reading: 68.4 C (Baseline: 18.2 C).
[2026-12-02 01:49:10] SMOKE_DETECT | Zone: Bay 3 Rack B | Status: ALARM_TRIGGERED | Sprinkler Valve: ACTIVATED.
[2026-12-02 01:51:04] DOOR_CONTACT | Location: Bay 3 Loading Shutter | State: CLOSED.`,
      },
      {
        doc_id: 'DOC-02',
        title: 'Night Watchman Shift Log — T. Nair',
        type: 'Interview Transcript',
        timestamp: '2026-12-02 07:15',
        content: `Statement recorded at 07:15 IST on 02 Dec 2026. T. Nair (Night Watchman, Harbour Gate): "I completed my patrol of Bays 1 through 4 at 01:15. Every shutter was locked and Bay 3 was completely quiet. Nobody entered or opened Bay 3 until the fire brigade arrived after the alarm sounded."`,
      },
      {
        doc_id: 'DOC-03',
        title: 'Supplier Delivery Manifest — Solvex Industrial',
        type: 'Delivery Manifest',
        timestamp: '2026-12-01 16:40',
        content: `Manifest ID: SLX-2026-4418 | Supplier: Solvex Industrial Chemicals.
Cargo: 12 sealed drums (200 L each) of Isopropyl Solvent Grade A | Assigned Bay: Bay 3 Rack B.
Delivery Time: 2026-12-01 16:40 | Vehicle: MH-12-TR-7741 | Received By: D. Kulkarni (Warehouse Supervisor).
Storage Advisory: Keep below 25 C and isolated from ungrounded electrical loads.`,
      },
    ],
  },
];
