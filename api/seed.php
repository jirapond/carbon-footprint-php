<?php

function seedDatabase(PDO $pdo): void
{
    $emissionFactors = [
        'airplane' => 0.255,
        'car' => 0.171,
        'train' => 0.041,
        'bus' => 0.089,
        'motorcycle' => 0.103,
        'other' => 0.150,
        'hotel_night' => 21.0,
        'meal' => 2.5,
        'electricity_kwh' => 0.527,
        'ac_hour' => 0.9,
        'paper_kg' => 1.84,
        'printing_page' => 0.005,
        'water_liter' => 0.0003,
        'banner_sqm' => 3.5,
    ];

    try {
        $stmt = $pdo->query('SELECT COUNT(*) as cnt FROM users');
        $userCount = (int)$stmt->fetch()['cnt'];

        if ($userCount === 0) {
            $hashedPassword = password_hash('Stab1234', PASSWORD_BCRYPT, ['cost' => 10]);
            $stmt = $pdo->prepare(
                'INSERT INTO users (id, username, password, first_name, last_name, role, created_at, updated_at)
                 VALUES (gen_random_uuid(), :username, :password, :first_name, :last_name, :role, NOW(), NOW())'
            );
            $stmt->execute([
                ':username' => 'Admin',
                ':password' => $hashedPassword,
                ':first_name' => 'ผู้ดูแล',
                ':last_name' => 'ระบบ',
                ':role' => 'admin',
            ]);
            error_log('[seed] Admin user created (username: Admin)');
        }

        $stmt = $pdo->query('SELECT COUNT(*) as cnt FROM conferences');
        $confCount = (int)$stmt->fetch()['cnt'];
        if ($confCount > 0) {
            error_log('[seed] Database already seeded, skipping');
            return;
        }

        error_log('[seed] Seeding database...');

        $stmt = $pdo->prepare(
            'INSERT INTO conferences (id, name, location, hotel_name, start_date, end_date, total_participants)
             VALUES (gen_random_uuid(), :name, :location, :hotel_name, :start_date, :end_date, :total_participants)
             RETURNING id'
        );
        $stmt->execute([
            ':name' => 'การประชุมวิชาการระดับชาติ ด้านสิ่งแวดล้อม ครั้งที่ 5',
            ':location' => 'กรุงเทพมหานคร',
            ':hotel_name' => 'โรงแรมเซ็นทาราแกรนด์',
            ':start_date' => '2026-03-15',
            ':end_date' => '2026-03-17',
            ':total_participants' => 150,
        ]);
        $confId = $stmt->fetch()['id'];

        $participants = [
            ['ดร.สมชาย วิทยาการ', 'จุฬาลงกรณ์มหาวิทยาลัย', 'airplane', 680, 2, 6],
            ['ผศ.ดร.วิภา สุขสันต์', 'มหาวิทยาลัยเชียงใหม่', 'airplane', 585, 2, 6],
            ['อ.ประสิทธิ์ มั่นคง', 'มหาวิทยาลัยขอนแก่น', 'train', 450, 2, 5],
            ['นายธนกร ใจเย็น', 'สถาบันวิจัยสิ่งแวดล้อม', 'car', 120, 1, 4],
            ['นางสาวพิมพ์ใจ รักษ์โลก', 'กรมควบคุมมลพิษ', 'bus', 35, 0, 3],
        ];

        $stmt = $pdo->prepare(
            'INSERT INTO participants (id, conference_id, name, organization, travel_mode, travel_distance_km, hotel_nights, meals_count)
             VALUES (gen_random_uuid(), :conf_id, :name, :org, :travel_mode, :distance, :hotel_nights, :meals_count)'
        );

        foreach ($participants as $p) {
            $stmt->execute([
                ':conf_id' => $confId,
                ':name' => $p[0],
                ':org' => $p[1],
                ':travel_mode' => $p[2],
                ':distance' => $p[3],
                ':hotel_nights' => $p[4],
                ':meals_count' => $p[5],
            ]);
        }

        $entries = [
            ['energy', 'ค่าไฟฟ้าห้องประชุมใหญ่ (3 วัน)', 450, 'kWh (ไฟฟ้า)', $emissionFactors['electricity_kwh']],
            ['energy', 'เครื่องปรับอากาศห้องประชุม (24 ชม.)', 24, 'ชม. (เครื่องปรับอากาศ)', $emissionFactors['ac_hour']],
            ['materials', 'เอกสารประกอบการประชุม', 500, 'แผ่น (พิมพ์)', $emissionFactors['printing_page']],
            ['materials', 'แบนเนอร์และป้ายประชาสัมพันธ์', 12, 'ตร.ม. (แบนเนอร์)', $emissionFactors['banner_sqm']],
            ['waste', 'น้ำดื่มบรรจุขวด', 600, 'ลิตร (น้ำ)', $emissionFactors['water_liter']],
        ];

        $stmt = $pdo->prepare(
            'INSERT INTO carbon_entries (id, conference_id, category, description, quantity, unit, emission_factor, total_carbon_kg)
             VALUES (gen_random_uuid(), :conf_id, :category, :description, :quantity, :unit, :emission_factor, :total_carbon_kg)'
        );

        foreach ($entries as $e) {
            $totalCarbon = $e[2] * $e[4];
            $stmt->execute([
                ':conf_id' => $confId,
                ':category' => $e[0],
                ':description' => $e[1],
                ':quantity' => $e[2],
                ':unit' => $e[3],
                ':emission_factor' => $e[4],
                ':total_carbon_kg' => $totalCarbon,
            ]);
        }

        error_log('[seed] Database seeded successfully');
    } catch (Exception $e) {
        error_log('[seed] Seed error: ' . $e->getMessage());
    }
}
