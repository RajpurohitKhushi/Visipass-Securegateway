import { connectDB, User, Pass } from './config/db.js';
import bcrypt from 'bcryptjs';

const runTest = async () => {
  console.log('--- Starting API Offline Logic Test ---');
  
  // 1. Connect
  await connectDB();

  // Clean data files by resetting them manually or deleting
  // For safety, we will just create unique emails for testing
  const testSuffix = Math.floor(Math.random() * 1000);
  const adminEmail = `admin_${testSuffix}@test.com`;
  const hostEmail = `host_${testSuffix}@test.com`;
  const visitorEmail = `visitor_${testSuffix}@test.com`;

  try {
    // 2. Create Admin
    console.log('Creating Admin User...');
    const salt = await bcrypt.genSalt(10);
    const adminHash = await bcrypt.hash('admin123', salt);
    
    const admin = await User.create({
      name: 'Test Admin',
      email: adminEmail,
      password: adminHash,
      role: 'admin',
      department: 'IT',
      active: true
    });
    console.log(`Admin created: ${admin.name} (ID: ${admin._id || admin.id})`);

    // 3. Create Host
    console.log('Creating Host User...');
    const hostHash = await bcrypt.hash('host123', salt);
    const host = await User.create({
      name: 'Test Host',
      email: hostEmail,
      password: hostHash,
      role: 'host',
      department: 'HR',
      active: true
    });
    console.log(`Host created: ${host.name} (ID: ${host._id || host.id})`);

    // 4. Pre-register Visitor
    console.log('Pre-registering Visitor...');
    const pass = await Pass.create({
      visitorName: 'Alice Johnson',
      visitorEmail: visitorEmail,
      visitorPhone: '123-456-7890',
      visitorCompany: 'Acme Corp',
      hostId: host._id || host.id,
      purpose: 'Interview',
      scheduledDate: new Date(),
      scheduledTime: '10:00 AM',
      status: 'pending',
      passCode: `VP-TEST-${testSuffix}`
    });
    console.log(`Pass created with code: ${pass.passCode} (Status: ${pass.status})`);

    // 5. Host Approves Pass
    console.log('Host approving pass...');
    const approvedPass = await Pass.findByIdAndUpdate(pass._id || pass.id, { status: 'approved' });
    console.log(`Pass status updated to: ${approvedPass.status}`);

    // 6. Security Check-in
    console.log('Security checking in visitor...');
    const checkedInPass = await Pass.findByIdAndUpdate(pass._id || pass.id, {
      status: 'checked-in',
      checkInTime: new Date(),
      checkedInBy: admin._id || admin.id // Using admin as operator for test
    });
    console.log(`Visitor checked in at: ${checkedInPass.checkInTime} (Status: ${checkedInPass.status})`);

    // 7. Security Check-out
    console.log('Security checking out visitor...');
    const checkedOutPass = await Pass.findByIdAndUpdate(pass._id || pass.id, {
      status: 'checked-out',
      checkOutTime: new Date(),
      checkedOutBy: admin._id || admin.id
    });
    console.log(`Visitor checked out at: ${checkedOutPass.checkOutTime} (Status: ${checkedOutPass.status})`);

    // 8. Verify Stats
    console.log('Checking stats query...');
    const allPasses = await Pass.find({});
    console.log(`Total passes in database: ${allPasses.length}`);
    const checkedOutCount = allPasses.filter(p => p.status === 'checked-out').length;
    console.log(`Checked-out passes count: ${checkedOutCount}`);

    if (checkedOutCount > 0) {
      console.log('\n✅ OFFLINE BUSINESS LOGIC TEST PASSED SUCCESSFULLY!');
    } else {
      console.error('\n❌ TEST FAILED: Status did not update correctly.');
    }

  } catch (error) {
    console.error('\n❌ TEST ERROR:', error);
  }
};

runTest();
