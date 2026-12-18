require('dotenv').config();
const prisma = require('./prismaClient');
const bcrypt = require('bcryptjs');
const GpaEngine = require('./services/gpaEngine');

const defaultGradingScale = [
  { grade: "A+", minMarks: 85, maxMarks: 100, gpv: 4.0 },
  { grade: "A", minMarks: 75, maxMarks: 84, gpv: 4.0 },
  { grade: "A-", minMarks: 70, maxMarks: 74, gpv: 3.7 },
  { grade: "B+", minMarks: 65, maxMarks: 69, gpv: 3.3 },
  { grade: "B", minMarks: 60, maxMarks: 64, gpv: 3.0 },
  { grade: "B-", minMarks: 55, maxMarks: 59, gpv: 2.7 },
  { grade: "C+", minMarks: 50, maxMarks: 54, gpv: 2.3 },
  { grade: "C", minMarks: 45, maxMarks: 49, gpv: 2.0 },
  { grade: "C-", minMarks: 40, maxMarks: 44, gpv: 1.7 },
  { grade: "E", minMarks: 0, maxMarks: 39, gpv: 0.0 }
];

const defaultClassificationRules = [
  { classification: "First Class", minGpa: 3.70 },
  { classification: "Second Class Upper Division", minGpa: 3.30 },
  { classification: "Second Class Lower Division", minGpa: 3.00 },
  { classification: "General Pass", minGpa: 2.00 }
];

const specialGrades = ["MC", "AC", "WH", "H", "M", "S", "Not Given"];

// Sample demo coursework for local exploration
const demoModules = [
  { semester: 1, moduleCode: "EE1301", moduleName: "Fundamentals of Electricity", grade: "A-" },
  { semester: 1, moduleCode: "EE1102", moduleName: "Programming Fundamentals", grade: "A" },
  { semester: 1, moduleCode: "ME1201", moduleName: "Engineering Drawing", grade: "B+" },
  { semester: 1, moduleCode: "IS1402", moduleName: "Mathematical Fundamentals for Engineers", grade: "A-" },

  { semester: 2, moduleCode: "CE2302", moduleName: "Mechanics of Materials", grade: "B+" },
  { semester: 2, moduleCode: "EE2202", moduleName: "Object Oriented Programming", grade: "A" },
  { semester: 2, moduleCode: "ME2302", moduleName: "Materials & Manufacturing Engineering", grade: "A-" },

  { semester: 3, moduleCode: "EC3202", moduleName: "Data Structures & Algorithms", grade: "A" },
  { semester: 3, moduleCode: "EC3305", moduleName: "Signals and Systems", grade: "B+" },
  { semester: 3, moduleCode: "EC3404", moduleName: "GUI Programming", grade: "A+" }
];

async function main() {
  console.log('Seeding default University Config...');

  const universityConfig = await prisma.universityConfig.upsert({
    where: { name: 'Engineering Faculty (4.00 Scale)' },
    update: {
      gradingScale: defaultGradingScale,
      classificationRules: defaultClassificationRules,
      specialGrades: specialGrades
    },
    create: {
      name: 'Engineering Faculty (4.00 Scale)',
      gpaScale: 4.0,
      rounding: 2,
      creditRule: 'SECOND_DIGIT_OF_MODULE_CODE',
      gradingScale: defaultGradingScale,
      classificationRules: defaultClassificationRules,
      specialGrades: specialGrades
    }
  });

  console.log('Successfully seeded University Config.');

  const seedPassword = process.env.SEED_USER_PASSWORD;
  if (!seedPassword) {
    console.log('SEED_USER_PASSWORD not set in .env; skipping demo user seed.');
    return;
  }

  const demoRegNumber = process.env.SEED_USER_REG || 'EG/2024/0001';
  const hashedPassword = await bcrypt.hash(seedPassword, 10);

  const user = await prisma.user.upsert({
    where: { registrationNumber: demoRegNumber },
    update: {
      firstName: 'Demo',
      lastName: 'Student',
      password: hashedPassword,
      universityConfigId: universityConfig.id
    },
    create: {
      registrationNumber: demoRegNumber,
      firstName: 'Demo',
      lastName: 'Student',
      password: hashedPassword,
      universityConfigId: universityConfig.id
    }
  });

  console.log(`Seeded demo user: ${user.firstName} ${user.lastName} (${user.registrationNumber})`);

  for (const mod of demoModules) {
    const existingModule = await prisma.module.findUnique({
      where: {
        moduleCode_userId: {
          moduleCode: mod.moduleCode,
          userId: user.id
        }
      }
    });

    if (existingModule) {
      await prisma.module.update({
        where: { id: existingModule.id },
        data: {
          moduleName: mod.moduleName,
          semester: mod.semester,
          isGpaCounted: true,
          moduleResults: {
            deleteMany: {},
            create: [{ attemptNumber: 1, grade: mod.grade, isProperAttempt: true }]
          }
        }
      });
    } else {
      await prisma.module.create({
        data: {
          moduleCode: mod.moduleCode,
          moduleName: mod.moduleName,
          semester: mod.semester,
          isGpaCounted: true,
          userId: user.id,
          moduleResults: {
            create: [{ attemptNumber: 1, grade: mod.grade, isProperAttempt: true }]
          }
        }
      });
    }
  }

  await prisma.user.updateMany({
    where: { universityConfigId: null },
    data: { universityConfigId: universityConfig.id }
  });

  const allUserModules = await prisma.module.findMany({
    where: { userId: user.id },
    include: { moduleResults: true }
  });
  const engine = new GpaEngine(universityConfig);
  const perf = engine.calculatePerformance(allUserModules);
  console.log(`Demo OGPA: ${perf.ogpa?.toFixed(2)} | Total Credits: ${perf.totalCountedCredits} | Standing: ${perf.classification}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
