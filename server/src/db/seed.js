import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { logger } from '../config/logger.js';
import { User } from '../models/User.js';
import { Building } from '../models/Building.js';

const __filename = fileURLToPath(import.meta.url);

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'CampusFix@123';

export async function seedDatabase() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const users = [
    {
      fullName: 'Dr. Anita Sharma',
      email: 'admin@campusfix.edu',
      role: 'admin',
      department: 'Estate & Facilities Management',
      hostel: null,
      phone: '+91-9810010001',
      studentId: null,
      staffSpecialization: null,
    },
    {
      fullName: 'Rajesh Verma',
      email: 'electrical.staff@campusfix.edu',
      role: 'staff',
      department: 'Maintenance Division',
      hostel: null,
      phone: '+91-9810010002',
      studentId: null,
      staffSpecialization: 'Electrical',
    },
    {
      fullName: 'Suresh Nair',
      email: 'network.staff@campusfix.edu',
      role: 'staff',
      department: 'IT & Network Services',
      hostel: null,
      phone: '+91-9810010003',
      studentId: null,
      staffSpecialization: 'Wi-Fi and networking',
    },
    {
      fullName: 'Aarav Patel',
      email: 'student@campusfix.edu',
      role: 'student',
      department: 'Computer Science & Engineering',
      hostel: 'Aryabhatta Hostel',
      phone: '+91-9810010004',
      studentId: 'CS2024001',
      staffSpecialization: null,
    },
  ];

  for (const u of users) {
    await User.updateOne(
      { email: u.email },
      {
        $setOnInsert: {
          fullName: u.fullName,
          email: u.email,
          passwordHash,
          role: u.role,
          department: u.department,
          hostel: u.hostel,
          phone: u.phone,
          studentId: u.studentId,
          staffSpecialization: u.staffSpecialization,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }

  const buildings = [
    {
      name: 'Aryabhatta Hostel',
      code: 'HOSTEL-A',
      type: 'hostel',
      floors: 5,
      locationDescription: 'North Campus Undergraduate Men Hostel',
    },
    {
      name: 'Kalpana Chawla Hostel',
      code: 'HOSTEL-K',
      type: 'hostel',
      floors: 5,
      locationDescription: 'North Campus Undergraduate Women Hostel',
    },
    {
      name: 'Academic Block C',
      code: 'ACAD-C',
      type: 'academic',
      floors: 4,
      locationDescription: 'Lecture Halls and CSE / ECE Faculty Wing',
    },
    {
      name: 'Central Computing & Innovation Lab',
      code: 'LAB-CCI',
      type: 'laboratory',
      floors: 3,
      locationDescription: '24x7 Computing Laboratories and Server Annex',
    },
    {
      name: 'Main Administrative Building',
      code: 'ADMIN-01',
      type: 'administrative',
      floors: 3,
      locationDescription: 'Registrar, Dean Office, and Student Affairs',
    },
  ];

  for (const b of buildings) {
    await Building.updateOne(
      { code: b.code },
      {
        $setOnInsert: {
          name: b.name,
          code: b.code,
          type: b.type,
          floors: b.floors,
          locationDescription: b.locationDescription,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }

  logger.info('MongoDB seeded successfully with demo users and campus buildings.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  connectDatabase()
    .then(() => seedDatabase())
    .then(async () => {
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (err) => {
      logger.error('Seed failed', { message: err.message });
      await disconnectDatabase().catch(() => {});
      process.exit(1);
    });
}
