// MongoDB Initialization Script for FindIt
// Runs automatically on first container boot against the `findit` database.
db = db.getSiblingDB('findit');

const collections = [
  'colleges',
  'platformadmins',
  'users',
  'locations',
  'reports',
  'matches',
  'claims',
  'notifications',
  'auditlogs'
];

collections.forEach((name) => {
  if (!db.getCollectionNames().includes(name)) {
    db.createCollection(name);
  }
});

// Core multi-tenant indexes
db.colleges.createIndex({ slug: 1 }, { unique: true });
db.colleges.createIndex({ collegeCode: 1 }, { unique: true });

db.platformadmins.createIndex({ email: 1 }, { unique: true });

db.users.createIndex({ tenantId: 1, email: 1 }, { unique: true });
db.users.createIndex({ tenantId: 1, role: 1, status: 1 });

db.locations.createIndex({ tenantId: 1, campusName: 1, building: 1 });
db.locations.createIndex({ tenantId: 1, parentLocationId: 1 });

db.reports.createIndex({ tenantId: 1, type: 1, status: 1 });
db.reports.createIndex({ tenantId: 1, 'item.category': 1, eventDate: -1 });
db.reports.createIndex({ tenantId: 1, reporterId: 1, createdAt: -1 });
db.reports.createIndex({ tenantId: 1, locationId: 1 });
db.reports.createIndex(
  {
    'item.name': 'text',
    'item.description': 'text',
    'item.tags': 'text',
    'item.brand': 'text'
  },
  {
    name: 'reports_item_text_idx',
    weights: {
      'item.name': 10,
      'item.tags': 6,
      'item.brand': 4,
      'item.description': 2
    }
  }
);

db.matches.createIndex(
  { tenantId: 1, lostReportId: 1, foundReportId: 1 },
  { unique: true }
);
db.matches.createIndex({ tenantId: 1, score: -1, status: 1 });

db.claims.createIndex({ tenantId: 1, claimantId: 1, createdAt: -1 });
db.claims.createIndex({ tenantId: 1, foundReportId: 1, status: 1 });

db.notifications.createIndex({ tenantId: 1, userId: 1, isRead: 1, createdAt: -1 });

db.auditlogs.createIndex({ tenantId: 1, createdAt: -1 });
db.auditlogs.createIndex({ createdAt: -1 });

print('FindIt MongoDB collections and indexes initialized.');
