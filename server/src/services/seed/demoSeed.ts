import bcrypt from 'bcryptjs';
import {
  AuditLog,
  Claim,
  College,
  Location,
  Match,
  Notification,
  PlatformAdmin,
  Report,
  User
} from '../../models';
import { generateMatchesForReport } from '../matching/matchingService';

const DEMO_PASSWORD_HASH_ROUNDS = 10;

export async function runDemoSeed(): Promise<void> {
  // Idempotency guard: if platform admin and VIT Chennai demo tenant already exist, skip seeding
  const existingAdmin = await PlatformAdmin.findOne({
    email: 'platform.admin@findit.demo'
  });
  const existingVit = await College.findOne({ slug: 'vit-chennai' });
  if (existingAdmin && existingVit) {
    return;
  }

  const [platformPassHash, adminPassHash, userPassHash] = await Promise.all([
    bcrypt.hash('FindItPlatform#2026', DEMO_PASSWORD_HASH_ROUNDS),
    bcrypt.hash('CollegeAdmin#2026', DEMO_PASSWORD_HASH_ROUNDS),
    bcrypt.hash('CampusUser#2026', DEMO_PASSWORD_HASH_ROUNDS)
  ]);

  // 1. Platform Admin
  const platformAdmin =
    existingAdmin ||
    (await PlatformAdmin.create({
      name: 'FindIt Platform Administrator',
      email: 'platform.admin@findit.demo',
      passwordHash: platformPassHash,
      status: 'ACTIVE'
    }));

  // 2. Demo Colleges (clearly labelled demonstration tenants)
  const collegesData = [
    {
      name: 'VIT Chennai (Demo Tenant)',
      slug: 'vit-chennai',
      collegeCode: 'VITCHN2026',
      emailDomains: ['vitstudent.demo', 'vit.demo'],
      registrationPolicy: 'OPEN_CODE' as const,
      status: 'ACTIVE' as const,
      campusInfo: {
        city: 'Chennai',
        state: 'Tamil Nadu',
        address: 'Vandalur-Kelambakkam Road, Chennai 600127 (Demo)',
        lostAndFoundDesk: 'AB1 Ground Floor Security Desk',
        supportEmail: 'lostfound@vit.demo',
        description:
          'Demonstration multi-tenant workspace modelled for a large multi-block engineering campus.'
      }
    },
    {
      name: 'CUSAT (Demo Tenant)',
      slug: 'cusat',
      collegeCode: 'CUSAT2026',
      emailDomains: ['cusat.demo'],
      registrationPolicy: 'OPEN_CODE' as const,
      status: 'ACTIVE' as const,
      campusInfo: {
        city: 'Kochi',
        state: 'Kerala',
        address: 'Thrikkakara Campus, Kochi 682022 (Demo)',
        lostAndFoundDesk: 'Student Amenity Centre Helpdesk',
        supportEmail: 'lostfound@cusat.demo',
        description:
          'Demonstration campus workspace for Cochin University of Science and Technology.'
      }
    },
    {
      name: 'Amrita University (Demo Tenant)',
      slug: 'amrita-university',
      collegeCode: 'AMRITA2026',
      emailDomains: ['amrita.demo'],
      registrationPolicy: 'OPEN_CODE' as const,
      status: 'ACTIVE' as const,
      campusInfo: {
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        address: 'Amritanagar, Ettimadai, Coimbatore 641112 (Demo)',
        lostAndFoundDesk: 'Academic Block 1 Reception',
        supportEmail: 'lostfound@amrita.demo',
        description:
          'Demonstration campus workspace showcasing isolated multi-college lost-and-found operations.'
      }
    }
  ];

  const colleges: Record<string, (typeof College)['prototype']> = {};
  for (const c of collegesData) {
    let doc = await College.findOne({ slug: c.slug });
    if (!doc) {
      doc = await College.create(c);
      await AuditLog.create({
        tenantId: doc._id,
        actorId: platformAdmin._id,
        actorScope: 'PLATFORM',
        actorRole: 'PLATFORM_ADMIN',
        action: 'COLLEGE_CREATED',
        targetType: 'COLLEGE',
        targetId: String(doc._id),
        metadata: { name: doc.name, slug: doc.slug }
      });
    }
    colleges[c.slug] = doc;
  }

  const vit = colleges['vit-chennai'];
  const cusat = colleges['cusat'];
  const amrita = colleges['amrita-university'];

  // 3. Hierarchical Campus Locations
  const vitAcadBlock = await Location.create({
    tenantId: vit._id,
    campusName: 'VIT Chennai Main Campus',
    building: 'Academic Block',
    area: 'Main Lobby'
  });
  const vitLibrary = await Location.create({
    tenantId: vit._id,
    campusName: 'VIT Chennai Main Campus',
    building: 'Academic Block',
    area: 'Library',
    parentLocationId: vitAcadBlock._id
  });
  const vitLab = await Location.create({
    tenantId: vit._id,
    campusName: 'VIT Chennai Main Campus',
    building: 'Academic Block',
    area: 'Computer Laboratory',
    parentLocationId: vitAcadBlock._id
  });
  const vitAb1 = await Location.create({
    tenantId: vit._id,
    campusName: 'VIT Chennai Main Campus',
    building: 'AB1',
    area: '2nd Floor Corridor'
  });
  const vitFoodCourt = await Location.create({
    tenantId: vit._id,
    campusName: 'VIT Chennai Main Campus',
    building: 'Food Court',
    area: 'North Plaza Seating'
  });
  const vitSports = await Location.create({
    tenantId: vit._id,
    campusName: 'VIT Chennai Main Campus',
    building: 'Sports Complex',
    area: 'Indoor Badminton Court'
  });

  const cusatSoe = await Location.create({
    tenantId: cusat._id,
    campusName: 'Thrikkakara Main Campus',
    building: 'School of Engineering',
    area: 'CS Block Seminar Hall'
  });
  const cusatLibrary = await Location.create({
    tenantId: cusat._id,
    campusName: 'Thrikkakara Main Campus',
    building: 'University Library',
    area: 'Reading Room'
  });

  const amritaAb1 = await Location.create({
    tenantId: amrita._id,
    campusName: 'Ettimadai Campus',
    building: 'Academic Block 1',
    area: 'Central Courtyard'
  });
  const amritaCanteen = await Location.create({
    tenantId: amrita._id,
    campusName: 'Ettimadai Campus',
    building: 'Main Canteen',
    area: 'Dining Hall'
  });

  // 4. Demo Users per Tenant
  const vitAdmin = await User.create({
    tenantId: vit._id,
    name: 'Meenakshi Sundaram (Demo Admin)',
    email: 'admin@vit.demo',
    passwordHash: adminPassHash,
    role: 'COLLEGE_ADMIN',
    department: 'Campus Security & Student Welfare',
    status: 'ACTIVE'
  });
  const vitStudent1 = await User.create({
    tenantId: vit._id,
    name: 'Aarav Nair (Demo Student)',
    email: 'aarav.nair@vitstudent.demo',
    passwordHash: userPassHash,
    role: 'CAMPUS_USER',
    department: 'Computer Science & Engineering',
    campusIdNumber: 'DEMO24CSE001',
    status: 'ACTIVE'
  });
  const vitStudent2 = await User.create({
    tenantId: vit._id,
    name: 'Divya Krishnan (Demo Student)',
    email: 'divya.k@vitstudent.demo',
    passwordHash: userPassHash,
    role: 'CAMPUS_USER',
    department: 'Electronics & Communication',
    campusIdNumber: 'DEMO24ECE019',
    status: 'ACTIVE'
  });
  const vitPendingUser = await User.create({
    tenantId: vit._id,
    name: 'Rohan Verma (Pending Demo)',
    email: 'rohan.v@vitstudent.demo',
    passwordHash: userPassHash,
    role: 'CAMPUS_USER',
    department: 'Mechanical Engineering',
    campusIdNumber: 'DEMO24MEC042',
    status: 'PENDING_APPROVAL'
  });

  const cusatAdmin = await User.create({
    tenantId: cusat._id,
    name: 'Lakshmi Menon (Demo Admin)',
    email: 'admin@cusat.demo',
    passwordHash: adminPassHash,
    role: 'COLLEGE_ADMIN',
    department: 'Student Affairs',
    status: 'ACTIVE'
  });
  const cusatStudent1 = await User.create({
    tenantId: cusat._id,
    name: 'Nikhil Thomas (Demo Student)',
    email: 'nikhil.t@cusat.demo',
    passwordHash: userPassHash,
    role: 'CAMPUS_USER',
    department: 'Information Technology',
    campusIdNumber: 'CUSATDEMO011',
    status: 'ACTIVE'
  });
  const cusatStudent2 = await User.create({
    tenantId: cusat._id,
    name: 'Ananya Raj (Demo Student)',
    email: 'ananya.r@cusat.demo',
    passwordHash: userPassHash,
    role: 'CAMPUS_USER',
    department: 'Computer Science',
    campusIdNumber: 'CUSATDEMO024',
    status: 'ACTIVE'
  });

  const amritaAdmin = await User.create({
    tenantId: amrita._id,
    name: 'Karthik Subramanian (Demo Admin)',
    email: 'admin@amrita.demo',
    passwordHash: adminPassHash,
    role: 'COLLEGE_ADMIN',
    department: 'Campus Administration',
    status: 'ACTIVE'
  });
  const amritaStudent1 = await User.create({
    tenantId: amrita._id,
    name: 'Sneha Iyer (Demo Student)',
    email: 'sneha.i@amrita.demo',
    passwordHash: userPassHash,
    role: 'CAMPUS_USER',
    department: 'Artificial Intelligence',
    campusIdNumber: 'AMRDEMO102',
    status: 'ACTIVE'
  });
  const amritaStudent2 = await User.create({
    tenantId: amrita._id,
    name: 'Pranav Rao (Demo Student)',
    email: 'pranav.r@amrita.demo',
    passwordHash: userPassHash,
    role: 'CAMPUS_USER',
    department: 'Data Science',
    campusIdNumber: 'AMRDEMO118',
    status: 'ACTIVE'
  });

  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000);

  // 5. VIT Chennai Reports (Strong Match, Possible Match, No Match, Completed Recovery)
  const vitLostWallet = await Report.create({
    tenantId: vit._id,
    reporterId: vitStudent1._id,
    type: 'LOST',
    item: {
      name: 'Black Leather Wallet',
      category: 'ACCESSORIES',
      colour: 'BLACK',
      brand: 'Wildcraft',
      model: 'Bi-Fold',
      description: 'Matte black leather bi-fold wallet misplaced near the 2nd-floor reading desks.',
      tags: ['wallet', 'black', 'leather', 'wildcraft']
    },
    locationId: vitLibrary._id,
    eventDate: daysAgo(2),
    privateVerification: {
      description: 'Contains a brass compass miniature charm and a faded metro smartcard.'
    },
    status: 'OPEN',
    statusHistory: [{ status: 'OPEN', changedAt: daysAgo(2), changedBy: vitStudent1._id }]
  });

  const vitFoundWallet = await Report.create({
    tenantId: vit._id,
    reporterId: vitStudent2._id,
    type: 'FOUND',
    item: {
      name: 'Black Wallet',
      category: 'ACCESSORIES',
      colour: 'BLACK',
      brand: 'Wildcraft',
      model: null,
      description: 'Found a black leather wallet on the study table inside the Academic Block Library.',
      tags: ['wallet', 'leather', 'black']
    },
    locationId: vitLibrary._id,
    eventDate: daysAgo(2),
    privateVerification: {
      description: 'Has a small brass compass token and a Chennai Metro card inside the inner sleeve.'
    },
    status: 'OPEN',
    statusHistory: [{ status: 'OPEN', changedAt: daysAgo(2), changedBy: vitStudent2._id }]
  });

  // Possible/moderate match pair (different buildings, 4 days apart, missing brand)
  const vitLostCalc = await Report.create({
    tenantId: vit._id,
    reporterId: vitStudent1._id,
    type: 'LOST',
    item: {
      name: 'Scientific Calculator',
      category: 'ELECTRONICS',
      colour: 'SILVER',
      brand: 'Casio',
      model: 'fx-991EX',
      description: 'Silver Casio scientific calculator left after afternoon lecture.',
      tags: ['calculator', 'casio', 'scientific']
    },
    locationId: vitAb1._id,
    eventDate: daysAgo(6),
    privateVerification: {
      description: 'Back cover has a small teal hexagon sticker near the battery compartment.'
    },
    status: 'OPEN',
    statusHistory: [{ status: 'OPEN', changedAt: daysAgo(6), changedBy: vitStudent1._id }]
  });

  const vitFoundCalc = await Report.create({
    tenantId: vit._id,
    reporterId: vitAdmin._id,
    submittedByAdminId: vitAdmin._id,
    type: 'FOUND',
    item: {
      name: 'Silver Calculator',
      category: 'ELECTRONICS',
      colour: 'SILVER',
      brand: null,
      model: null,
      description: 'Turned in to security desk from the Food Court tables.',
      tags: ['calculator', 'silver']
    },
    locationId: vitFoodCourt._id,
    eventDate: daysAgo(3),
    privateVerification: {
      description: 'Teal hexagon sticker on rear casing.'
    },
    status: 'OPEN',
    statusHistory: [{ status: 'OPEN', changedAt: daysAgo(3), changedBy: vitAdmin._id }]
  });

  // Non-matching standalone report
  await Report.create({
    tenantId: vit._id,
    reporterId: vitStudent2._id,
    type: 'LOST',
    item: {
      name: 'Navy Blue Insulated Water Bottle',
      category: 'BOTTLES_LUNCHBOX',
      colour: 'BLUE',
      brand: 'Milton',
      model: 'Thermosteel 750ml',
      description: 'Left beside the indoor badminton court bench after practice.',
      tags: ['bottle', 'milton', 'thermosteel', 'blue']
    },
    locationId: vitSports._id,
    eventDate: daysAgo(1),
    privateVerification: {
      description: 'Minor dent near the base rim and initials DK scratched under the cap.'
    },
    status: 'OPEN',
    statusHistory: [{ status: 'OPEN', changedAt: daysAgo(1), changedBy: vitStudent2._id }]
  });

  // Completed recovery pair for analytics & claim history
  const vitReturnedLost = await Report.create({
    tenantId: vit._id,
    reporterId: vitStudent1._id,
    type: 'LOST',
    item: {
      name: 'Wireless Earbuds Case',
      category: 'ELECTRONICS',
      colour: 'WHITE',
      brand: 'Sony',
      model: 'WF-C500',
      description: 'White charging case dropped in Computer Laboratory.',
      tags: ['earbuds', 'sony', 'white']
    },
    locationId: vitLab._id,
    eventDate: daysAgo(10),
    privateVerification: {
      description: 'Serial ends in 842K and left bud has a blue silicone tip.'
    },
    status: 'RETURNED',
    statusHistory: [
      { status: 'OPEN', changedAt: daysAgo(10), changedBy: vitStudent1._id },
      { status: 'RETURNED', changedAt: daysAgo(8), changedBy: vitAdmin._id, note: 'Verified and returned at AB1 Desk' }
    ]
  });

  const vitReturnedFound = await Report.create({
    tenantId: vit._id,
    reporterId: vitStudent2._id,
    type: 'FOUND',
    item: {
      name: 'White Sony Earbuds',
      category: 'ELECTRONICS',
      colour: 'WHITE',
      brand: 'Sony',
      model: 'WF-C500',
      description: 'Picked up next to workstation 14 in the Computer Lab.',
      tags: ['earbuds', 'sony', 'white']
    },
    locationId: vitLab._id,
    eventDate: daysAgo(10),
    privateVerification: {
      description: 'One earbud has a mismatched blue ear tip.'
    },
    status: 'RETURNED',
    statusHistory: [
      { status: 'OPEN', changedAt: daysAgo(10), changedBy: vitStudent2._id },
      { status: 'RESERVED', changedAt: daysAgo(9), changedBy: vitAdmin._id },
      { status: 'RETURNED', changedAt: daysAgo(8), changedBy: vitAdmin._id }
    ]
  });

  // Run the real Smart Matching Engine on the VIT OPEN reports
  await generateMatchesForReport(vitFoundWallet._id as any);
  await generateMatchesForReport(vitFoundCalc._id as any);

  // Create a Pending claim on the wallet match and a Completed claim on the earbuds
  const walletMatch = await Match.findOne({
    tenantId: vit._id,
    lostReportId: vitLostWallet._id,
    foundReportId: vitFoundWallet._id
  });

  if (walletMatch) {
    await Claim.create({
      tenantId: vit._id,
      matchId: walletMatch._id,
      lostReportId: vitLostWallet._id,
      foundReportId: vitFoundWallet._id,
      claimantId: vitStudent1._id,
      proofDescription:
        'Inside the hidden flap there is a small brass compass charm and a Chennai Metro card with a slight bend on the corner.',
      status: 'PENDING'
    });
  }

  await Claim.create({
    tenantId: vit._id,
    lostReportId: vitReturnedLost._id,
    foundReportId: vitReturnedFound._id,
    claimantId: vitStudent1._id,
    proofDescription:
      'The left earbud has a blue silicone tip instead of white, and the case serial ends with 842K.',
    status: 'COMPLETED',
    reviewNotes: 'Proof matched security desk inspection.',
    reviewedBy: vitAdmin._id,
    reviewedAt: daysAgo(9),
    handoverNotes: 'Verified student ID and handed over at AB1 desk.',
    completedAt: daysAgo(8)
  });

  // Also add a rejected claim example on the calculator
  await Claim.create({
    tenantId: vit._id,
    lostReportId: vitLostCalc._id,
    foundReportId: vitFoundCalc._id,
    claimantId: vitStudent2._id,
    proofDescription: 'It has a red sticker on the back with my name written in marker.',
    status: 'REJECTED',
    reviewNotes: 'Sticker colour did not match physical item held at security desk.',
    reviewedBy: vitAdmin._id,
    reviewedAt: daysAgo(2)
  });

  // 6. CUSAT Demo Reports (Isolated Tenant 2)
  const cusatLost = await Report.create({
    tenantId: cusat._id,
    reporterId: cusatStudent1._id,
    type: 'LOST',
    item: {
      name: 'Black Leather Wallet',
      category: 'ACCESSORIES',
      colour: 'BLACK',
      brand: 'Wildcraft',
      description: 'Identical item name in CUSAT to prove strict tenant isolation from VIT Chennai.',
      tags: ['wallet', 'black', 'leather']
    },
    locationId: cusatSoe._id,
    eventDate: daysAgo(2),
    privateVerification: {
      description: 'Contains CUSAT library barcode card.'
    },
    status: 'OPEN'
  });

  const cusatFound = await Report.create({
    tenantId: cusat._id,
    reporterId: cusatStudent2._id,
    type: 'FOUND',
    item: {
      name: 'USB-C Laptop Charger',
      category: 'ELECTRONICS',
      colour: 'BLACK',
      brand: 'Lenovo',
      model: '65W PD',
      description: 'Found plugged into a reading table outlet in University Library.',
      tags: ['charger', 'lenovo', 'usb-c']
    },
    locationId: cusatLibrary._id,
    eventDate: daysAgo(1),
    privateVerification: {
      description: 'Has a yellow cable tie wrapped around the power cord.'
    },
    status: 'OPEN'
  });
  await generateMatchesForReport(cusatLost._id as any);
  await generateMatchesForReport(cusatFound._id as any);

  // 7. Amrita University Demo Reports (Isolated Tenant 3)
  const amritaLost = await Report.create({
    tenantId: amrita._id,
    reporterId: amritaStudent1._id,
    type: 'LOST',
    item: {
      name: 'Hostel Keychain Set',
      category: 'KEYS',
      colour: 'SILVER',
      brand: null,
      description: 'Set of 3 silver keys on a braided paracord lanyard lost near Central Courtyard.',
      tags: ['keys', 'keychain', 'lanyard']
    },
    locationId: amritaAb1._id,
    eventDate: daysAgo(1),
    privateVerification: {
      description: 'Room tag engraved with B-314.'
    },
    status: 'OPEN'
  });

  const amritaFound = await Report.create({
    tenantId: amrita._id,
    reporterId: amritaStudent2._id,
    type: 'FOUND',
    item: {
      name: 'Silver Keychain with Lanyard',
      category: 'KEYS',
      colour: 'SILVER',
      brand: null,
      description: 'Found three keys on a braided lanyard near Academic Block 1 steps.',
      tags: ['keys', 'lanyard', 'silver']
    },
    locationId: amritaAb1._id,
    eventDate: daysAgo(1),
    privateVerification: {
      description: 'Small metallic tag reads B-314.'
    },
    status: 'OPEN'
  });
  await generateMatchesForReport(amritaLost._id as any);
  await generateMatchesForReport(amritaFound._id as any);

  // Seed a welcome notification for pending approval demo visibility
  await Notification.create({
    tenantId: vit._id,
    userId: vitAdmin._id,
    type: 'CLAIM_SUBMITTED',
    title: 'Pending account approval: Rohan Verma',
    message: `New registration awaiting review in Users (${vitPendingUser.email}).`,
    referenceId: vitPendingUser._id as any,
    referenceType: 'USER'
  });

  await AuditLog.create({
    tenantId: cusat._id,
    actorId: cusatAdmin._id,
    actorScope: 'COLLEGE',
    actorRole: 'COLLEGE_ADMIN',
    action: 'DEMO_TENANT_INITIALIZED',
    targetType: 'COLLEGE',
    targetId: String(cusat._id),
    metadata: { collegeCode: cusat.collegeCode }
  });

  await AuditLog.create({
    tenantId: amrita._id,
    actorId: amritaAdmin._id,
    actorScope: 'COLLEGE',
    actorRole: 'COLLEGE_ADMIN',
    action: 'DEMO_TENANT_INITIALIZED',
    targetType: 'COLLEGE',
    targetId: String(amrita._id),
    metadata: { collegeCode: amrita.collegeCode }
  });
}
