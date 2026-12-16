import bcrypt from 'bcrypt';
import { pool, withTransaction } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { calculateQuote, DEFAULTS } from '../src/calculations/quoteCalculation.js';
import { buildSchedule, maturityDate } from '../src/calculations/scheduleCalculation.js';
import { addDays, addMonths } from '../src/calculations/money.js';
import { formatCode } from '../src/utils/response.js';

const today = new Date().toISOString().slice(0, 10);

async function resetTables(conn) {
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  const tables = [
    'auditLogs',
    'payouts',
    'deathClaims',
    'surrenderRequests',
    'loanTransactions',
    'loans',
    'revivalRequests',
    'policyStatusHistory',
    'receiptAllocations',
    'installments',
    'receipts',
    'policies',
    'nominees',
    'proposals',
    'proposers',
    'planRates',
    'plans',
    'settings',
    'accessRequests',
    'sessions',
    'users',
  ];
  for (const t of tables) {
    await conn.query(`TRUNCATE TABLE ${t}`);
  }
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');
}

async function seed() {
  const forceReset = process.argv.includes('--reset');
  const [existing] = await pool.query('SELECT COUNT(*) AS cnt FROM users');
  if (existing[0].cnt > 0 && !forceReset) {
    console.log('Database already seeded. Pass --reset to re-seed.');
    await pool.end();
    return;
  }

  const passwordHash = await bcrypt.hash(env.seedPassword, 12);

  await withTransaction(async (conn) => {
    if (forceReset) {
      await resetTables(conn);
    }

    // 1. Users
    const userSpecs = [
      ['System Admin', 'admin@demo.in', '9000000001', 'ADMIN'],
      ['Chief Underwriter', 'uw@demo.in', '9000000002', 'UNDERWRITER'],
      ['Branch Cashier', 'cashier@demo.in', '9000000003', 'CASHIER'],
      ['Claims Officer', 'claims@demo.in', '9000000004', 'CLAIMS_OFFICER'],
      ['Aarav Sharma', 'agent1@demo.in', '9000000005', 'AGENT'],
      ['Priya Nair', 'agent2@demo.in', '9000000006', 'AGENT'],
      ['Rohan Verma', 'customer1@demo.in', '9876543210', 'CUSTOMER'],
      ['Sneha Kulkarni', 'customer2@demo.in', '9876543211', 'CUSTOMER'],
    ];

    const users = {};
    for (const [fullName, email, mobile, role] of userSpecs) {
      const [r] = await conn.query(
        'INSERT INTO users (fullName, email, mobile, passwordHash, role, isActive) VALUES (?, ?, ?, ?, ?, TRUE)',
        [fullName, email, mobile, passwordHash, role]
      );
      users[email] = r.insertId;
    }

    // 2. Settings
    await conn.query('INSERT INTO settings (settingKey, settingValue) VALUES (?, ?)', [
      'businessDate',
      JSON.stringify(today),
    ]);
    await conn.query('INSERT INTO settings (settingKey, settingValue) VALUES (?, ?)', [
      'quoteDefaults',
      JSON.stringify(DEFAULTS),
    ]);

    // 3. Plans + G7 Rates
    const [endowRes] = await conn.query(
      `INSERT INTO plans (code, name, planType, minEntryAge, maxEntryAge, minTerm, maxTerm, maxMaturityAge,
        minSumAssured, maxSumAssured, sumAssuredStep, bonusRatePer1000, graceDays, graceDaysMonthly, isActive)
       VALUES ('ENDOW-01', 'Secure Endowment', 'ENDOWMENT', 18, 55, 5, 30, 75, 100000, 10000000, 50000, 45.00, 30, 15, TRUE)`
    );
    const [termRes] = await conn.query(
      `INSERT INTO plans (code, name, planType, minEntryAge, maxEntryAge, minTerm, maxTerm, maxMaturityAge,
        minSumAssured, maxSumAssured, sumAssuredStep, bonusRatePer1000, graceDays, graceDaysMonthly, isActive)
       VALUES ('TERM-01', 'Shield Term', 'TERM', 18, 55, 5, 30, 75, 500000, 20000000, 100000, 0.00, 30, 15, TRUE)`
    );

    const g7Rates = [
      [18, 25, 4.0],
      [26, 35, 4.5],
      [36, 45, 5.75],
      [46, 55, 7.5],
    ];

    for (const planId of [endowRes.insertId, termRes.insertId]) {
      for (const [minAge, maxAge, ratePer1000] of g7Rates) {
        await conn.query(
          'INSERT INTO planRates (planId, minAge, maxAge, ratePer1000) VALUES (?, ?, ?, ?)',
          [planId, minAge, maxAge, ratePer1000]
        );
      }
    }

    const endowPlan = {
      id: endowRes.insertId,
      minEntryAge: 18,
      maxEntryAge: 55,
      minTerm: 5,
      maxTerm: 30,
      maxMaturityAge: 75,
      minSumAssured: 100000,
      maxSumAssured: 10000000,
      sumAssuredStep: 50000,
      rates: g7Rates.map(([minAge, maxAge, ratePer1000]) => ({ minAge, maxAge, ratePer1000 })),
    };

    // 4. Proposers
    const dob30 = addMonths(today, -30 * 12);
    const [p1Res] = await conn.query(
      `INSERT INTO proposers (userId, agentId, fullName, dateOfBirth, gender, mobile, email, pan, address, occupation, tobaccoUse)
       VALUES (?, ?, 'Rohan Verma', ?, 'MALE', '9876543210', 'customer1@demo.in', 'ABCDE1234F', '42 MG Road, Bengaluru', 'Software Engineer', FALSE)`,
      [users['customer1@demo.in'], users['agent1@demo.in'], dob30]
    );
    const [p2Res] = await conn.query(
      `INSERT INTO proposers (userId, agentId, fullName, dateOfBirth, gender, mobile, email, pan, address, occupation, tobaccoUse)
       VALUES (?, ?, 'Sneha Kulkarni', ?, 'FEMALE', '9876543211', 'customer2@demo.in', 'FGHIJ5678K', '18 FC Road, Pune', 'Architect', FALSE)`,
      [users['customer2@demo.in'], users['agent1@demo.in'], dob30]
    );
    const [p3Res] = await conn.query(
      `INSERT INTO proposers (userId, agentId, fullName, dateOfBirth, gender, mobile, email, pan, address, occupation, tobaccoUse)
       VALUES (NULL, ?, 'Vikram Mehta', ?, 'MALE', '9876543212', 'vikram@example.in', 'KLMNO9012P', '7 Park Street, Kolkata', 'Doctor', FALSE)`,
      [users['agent2@demo.in'], dob30]
    );

    const proposerIds = [p1Res.insertId, p2Res.insertId, p3Res.insertId];
    let receiptCounter = 0;

    async function nextReceipt(connRef, data) {
      receiptCounter += 1;
      const [r] = await connRef.query(
        `INSERT INTO receipts (receiptNumber, proposalId, policyId, receiptType, amount, paymentMethod, referenceNumber, receiptDate, createdBy)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          formatCode('RC', receiptCounter),
          data.proposalId || null,
          data.policyId || null,
          data.receiptType,
          data.amount,
          data.paymentMethod || 'UPI',
          data.referenceNumber || `UTR${100000 + receiptCounter}`,
          data.receiptDate,
          data.createdBy,
        ]
      );
      return r.insertId;
    }

    async function createPolicyScenario({
      proposerId,
      agentId,
      sumAssured,
      termYears,
      paymentMode,
      commencementDate,
      paidCount,
      status = 'IN_FORCE',
      paidUpSumAssured = null,
      historyMoves = [],
    }) {
      const q = calculateQuote(
        { dateOfBirth: dob30, sumAssured, termYears, paymentMode, tobaccoUse: false, onDate: commencementDate },
        endowPlan,
        DEFAULTS
      );
      if (!q.ok) {
        throw new Error(`Quote failed for seed scenario: ${q.errors.join(', ')}`);
      }

      const [propRes] = await conn.query(
        `INSERT INTO proposals (proposalNumber, proposerId, planId, agentId, sumAssured, termYears, paymentMode,
          annualPremium, installmentPremium, premiumBreakdown, status, decidedBy, decidedAt, createdBy)
         VALUES ('TEMP', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ISSUED', ?, NOW(), ?)`,
        [
          proposerId,
          endowPlan.id,
          agentId,
          sumAssured,
          termYears,
          paymentMode,
          q.annualPremium,
          q.installmentPremium,
          JSON.stringify(q),
          users['uw@demo.in'],
          agentId,
        ]
      );
      const proposalId = propRes.insertId;
      await conn.query('UPDATE proposals SET proposalNumber = ? WHERE id = ?', [
        formatCode('PR', proposalId),
        proposalId,
      ]);

      await conn.query(
        `INSERT INTO nominees (proposalId, fullName, relation, dateOfBirth, sharePercent)
         VALUES (?, 'Meera Verma', 'SPOUSE', ?, 100.00)`,
        [proposalId, dob30]
      );

      const matDate = maturityDate(commencementDate, termYears);
      const [polRes] = await conn.query(
        `INSERT INTO policies (policyNumber, proposalId, proposerId, planId, agentId, sumAssured, termYears, paymentMode,
          annualPremium, installmentPremium, commencementDate, maturityDate, status, paidUpSumAssured)
         VALUES ('TEMP', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          proposalId,
          proposerId,
          endowPlan.id,
          agentId,
          sumAssured,
          termYears,
          paymentMode,
          q.annualPremium,
          q.installmentPremium,
          commencementDate,
          matDate,
          status,
          paidUpSumAssured,
        ]
      );
      const policyId = polRes.insertId;
      await conn.query('UPDATE policies SET policyNumber = ? WHERE id = ?', [formatCode('LI', policyId), policyId]);

      const schedule = buildSchedule({
        commencementDate,
        termYears,
        paymentMode,
        installmentPremium: q.installmentPremium,
      });

      const firstRecId = await nextReceipt(conn, {
        proposalId,
        policyId,
        receiptType: 'FIRST_PREMIUM',
        amount: q.installmentPremium,
        receiptDate: commencementDate,
        createdBy: users['cashier@demo.in'],
      });

      for (const item of schedule) {
        const isPaid = item.installmentNumber <= paidCount;
        let recId = null;
        if (isPaid) {
          recId =
            item.installmentNumber === 1
              ? firstRecId
              : await nextReceipt(conn, {
                  policyId,
                  receiptType: 'RENEWAL',
                  amount: item.amount,
                  receiptDate: item.dueDate,
                  createdBy: users['cashier@demo.in'],
                });
        }
        const [instRes] = await conn.query(
          `INSERT INTO installments (policyId, installmentNumber, dueDate, amount, status, paidDate, receiptId)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            policyId,
            item.installmentNumber,
            item.dueDate,
            item.amount,
            isPaid ? 'PAID' : 'DUE',
            isPaid ? item.dueDate : null,
            recId,
          ]
        );
        if (isPaid && recId) {
          await conn.query('INSERT INTO receiptAllocations (receiptId, installmentId) VALUES (?, ?)', [
            recId,
            instRes.insertId,
          ]);
        }
      }

      await conn.query(
        `INSERT INTO policyStatusHistory (policyId, fromStatus, toStatus, reason, changedBy, businessDate)
         VALUES (?, 'NEW', 'IN_FORCE', 'Policy issued', ?, ?)`,
        [policyId, users['uw@demo.in'], commencementDate]
      );
      for (const mv of historyMoves) {
        await conn.query(
          `INSERT INTO policyStatusHistory (policyId, fromStatus, toStatus, reason, changedBy, businessDate)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [policyId, mv.from, mv.to, mv.reason, users['admin@demo.in'], mv.date]
        );
      }

      return { policyId, q };
    }

    // (a) new in-force
    await createPolicyScenario({
      proposerId: proposerIds[0],
      agentId: users['agent1@demo.in'],
      sumAssured: 500000,
      termYears: 15,
      paymentMode: 'MONTHLY',
      commencementDate: addDays(today, -10),
      paidCount: 1,
    });

    // (b) yearly Rs 4,300, commenced 4.5 years ago, 5 instalments paid
    await createPolicyScenario({
      proposerId: proposerIds[0],
      agentId: users['agent1@demo.in'],
      sumAssured: 1000000,
      termYears: 15,
      paymentMode: 'YEARLY',
      commencementDate: addMonths(today, -54),
      paidCount: 5,
    });

    // (c) inside grace (monthly due 5 days ago, grace 15 days)
    await createPolicyScenario({
      proposerId: proposerIds[1],
      agentId: users['agent1@demo.in'],
      sumAssured: 500000,
      termYears: 10,
      paymentMode: 'MONTHLY',
      commencementDate: addDays(addMonths(today, -1), -5),
      paidCount: 1,
    });

    // (d) lapsed under 2 years
    const lapsedComm = addMonths(today, -14);
    await createPolicyScenario({
      proposerId: proposerIds[1],
      agentId: users['agent1@demo.in'],
      sumAssured: 500000,
      termYears: 10,
      paymentMode: 'YEARLY',
      commencementDate: lapsedComm,
      paidCount: 1,
      status: 'LAPSED',
      historyMoves: [
        { from: 'IN_FORCE', to: 'LAPSED', reason: 'Unpaid after grace period', date: addDays(addMonths(lapsedComm, 12), 31) },
      ],
    });

    // (e) paid-up (3+ years paid, then unpaid beyond grace)
    const paidUpComm = addMonths(today, -50);
    await createPolicyScenario({
      proposerId: proposerIds[0],
      agentId: users['agent1@demo.in'],
      sumAssured: 1000000,
      termYears: 15,
      paymentMode: 'YEARLY',
      commencementDate: paidUpComm,
      paidCount: 3,
      status: 'PAID_UP',
      paidUpSumAssured: 200000,
      historyMoves: [
        { from: 'IN_FORCE', to: 'PAID_UP', reason: 'Converted to paid-up after 3+ years paid', date: addDays(addMonths(paidUpComm, 36), 31) },
      ],
    });

    // (f) with an open loan
    const loanScenario = await createPolicyScenario({
      proposerId: proposerIds[0],
      agentId: users['agent1@demo.in'],
      sumAssured: 1000000,
      termYears: 15,
      paymentMode: 'YEARLY',
      commencementDate: addMonths(today, -48),
      paidCount: 4,
    });
    const disbDate = addDays(today, -60);
    const [loanRes] = await conn.query(
      `INSERT INTO loans (policyId, principalRequested, principalApproved, principalOutstanding, interestOutstanding,
        interestAccruedUpto, disbursedDate, status, requestedBy, decidedBy)
       VALUES (?, 50000.00, 50000.00, 50000.00, 0.00, ?, ?, 'APPROVED', ?, ?)`,
      [loanScenario.policyId, disbDate, disbDate, users['customer1@demo.in'], users['claims@demo.in']]
    );
    await conn.query(
      `INSERT INTO loanTransactions (loanId, type, amount, principalPart, interestPart, paymentMethod, referenceNumber, txnDate, createdBy)
       VALUES (?, 'DISBURSEMENT', 50000.00, 50000.00, 0.00, 'NET_BANKING', 'LN_DISB_001', ?, ?)`,
      [loanRes.insertId, disbDate, users['claims@demo.in']]
    );

    // (g) all paid and maturing in 5 days (5-year term)
    const matComm = addDays(addMonths(today, -60), 5);
    await createPolicyScenario({
      proposerId: proposerIds[2],
      agentId: users['agent2@demo.in'],
      sumAssured: 500000,
      termYears: 5,
      paymentMode: 'YEARLY',
      commencementDate: matComm,
      paidCount: 5,
    });

    // (h) pending proposal
    const pendQ = calculateQuote(
      { dateOfBirth: dob30, sumAssured: 500000, termYears: 15, paymentMode: 'YEARLY', tobaccoUse: false, onDate: today },
      endowPlan,
      DEFAULTS
    );
    const [hRes] = await conn.query(
      `INSERT INTO proposals (proposalNumber, proposerId, planId, agentId, sumAssured, termYears, paymentMode,
        annualPremium, installmentPremium, premiumBreakdown, status, createdBy)
       VALUES ('TEMP', ?, ?, ?, 500000, 15, 'YEARLY', ?, ?, ?, 'PENDING', ?)`,
      [proposerIds[1], endowPlan.id, users['agent1@demo.in'], pendQ.annualPremium, pendQ.installmentPremium, JSON.stringify(pendQ), users['agent1@demo.in']]
    );
    await conn.query('UPDATE proposals SET proposalNumber = ? WHERE id = ?', [formatCode('PR', hRes.insertId), hRes.insertId]);
    await conn.query(
      `INSERT INTO nominees (proposalId, fullName, relation, dateOfBirth, sharePercent) VALUES (?, 'Amit Kulkarni', 'SPOUSE', ?, 100.00)`,
      [hRes.insertId, dob30]
    );

    // (i) approved proposal awaiting first receipt
    const [iRes] = await conn.query(
      `INSERT INTO proposals (proposalNumber, proposerId, planId, agentId, sumAssured, termYears, paymentMode,
        annualPremium, installmentPremium, premiumBreakdown, status, decidedBy, decidedAt, createdBy)
       VALUES ('TEMP', ?, ?, ?, 500000, 15, 'YEARLY', ?, ?, ?, 'APPROVED', ?, NOW(), ?)`,
      [proposerIds[2], endowPlan.id, users['agent2@demo.in'], pendQ.annualPremium, pendQ.installmentPremium, JSON.stringify(pendQ), users['uw@demo.in'], users['agent2@demo.in']]
    );
    await conn.query('UPDATE proposals SET proposalNumber = ? WHERE id = ?', [formatCode('PR', iRes.insertId), iRes.insertId]);
    await conn.query(
      `INSERT INTO nominees (proposalId, fullName, relation, dateOfBirth, sharePercent) VALUES (?, 'Kavita Mehta', 'SPOUSE', ?, 100.00)`,
      [iRes.insertId, dob30]
    );
  });

  console.log('Seed completed successfully.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
