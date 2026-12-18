const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Build a realistic set of demo records relative to the current time so the
 * seeded board always has recent activity and upcoming-looking dates.
 */
export function buildSeedItems(now = new Date()) {
  const daysAgo = (days, extraHours = 0) =>
    new Date(now.getTime() - days * DAY_MS - extraHours * 60 * 60 * 1000);

  return [
    {
      title: 'Black laptop sleeve with charger inside',
      description:
        'Black Dell sleeve with a 65W charger and a blue USB-C cable in the front pocket. Left it after the evening coding club meet.',
      type: 'lost',
      category: 'Electronics',
      location: 'Central Library, 2nd floor reading room',
      occurredAt: daysAgo(1, 4),
      contactName: 'Aisha Khan',
      contactEmail: 'aisha.khan@example.edu',
      status: 'open',
      createdAt: daysAgo(0, 20),
    },
    {
      title: 'Set of keys with a blue lanyard',
      description:
        'Three brass keys on a blue Campus Fest lanyard, found near the two-wheeler parking rows. One key has a small green tag.',
      type: 'found',
      category: 'Keys',
      location: 'Parking Lot B',
      occurredAt: daysAgo(0, 5),
      contactName: 'Rahul Verma',
      contactEmail: 'rahul.verma@example.edu',
      status: 'open',
      createdAt: daysAgo(0, 3),
    },
    {
      title: 'Brown leather wallet near the bus stop',
      description:
        'Bifold brown wallet with my library card and metro card inside. No cash, but I really need the cards back.',
      type: 'lost',
      category: 'Accessories',
      location: 'Main Gate Bus Stop',
      occurredAt: daysAgo(4, 2),
      contactName: 'Nikhil Sharma',
      contactEmail: 'nikhil.sharma@example.edu',
      status: 'open',
      createdAt: daysAgo(3, 1),
    },
    {
      title: 'Casio fx-991ES scientific calculator',
      description:
        "Scientific calculator with 'R.H.' written in marker on the back. Found on the last bench after the morning exam.",
      type: 'found',
      category: 'Electronics',
      location: 'Exam Hall 2',
      occurredAt: daysAgo(2, 1),
      contactName: 'Meera Nair',
      contactEmail: 'meera.nair@example.edu',
      status: 'open',
      createdAt: daysAgo(1, 2),
    },
    {
      title: 'Student ID card — Ananya Rao',
      description:
        'ID card for Ananya Rao, CSE third year. It probably slipped out of my pocket near the cafeteria billing counter.',
      type: 'lost',
      category: 'ID & Cards',
      location: 'Main Cafeteria',
      occurredAt: daysAgo(1, 6),
      contactName: 'Ananya Rao',
      contactEmail: 'ananya.rao@example.edu',
      status: 'open',
      createdAt: daysAgo(1, 2),
    },
    {
      title: 'Clean Code textbook (Indian edition)',
      description:
        'Lost my Clean Code paperback with yellow sticky notes in chapters 2 and 3. My name is written inside the front cover.',
      type: 'lost',
      category: 'Books',
      location: 'Library returns desk',
      occurredAt: daysAgo(3, 3),
      contactName: 'Karthik Reddy',
      contactEmail: 'karthik.reddy@example.edu',
      status: 'open',
      createdAt: daysAgo(2, 4),
    },
    {
      title: 'Grey zip-up hoodie, size M',
      description:
        'Plain grey hoodie, size M, left on the chair in Computer Science Lab 3. Kept it with the lab assistant for safekeeping.',
      type: 'found',
      category: 'Clothing',
      location: 'Computer Science Lab 3',
      occurredAt: daysAgo(2, 5),
      contactName: 'Sneha Patil',
      contactEmail: 'sneha.patil@example.edu',
      status: 'open',
      createdAt: daysAgo(2, 1),
    },
    {
      title: 'White wireless earbuds case',
      description:
        'White earbud charging case with one earbud missing. Lost while jogging around the sports track in the evening.',
      type: 'lost',
      category: 'Electronics',
      location: 'Sports Complex track',
      occurredAt: daysAgo(5, 2),
      contactName: 'Divya Menon',
      contactEmail: 'divya.menon@example.edu',
      status: 'open',
      createdAt: daysAgo(4, 2),
    },
    {
      title: 'Library card in a clear holder',
      description:
        "Library card in a clear plastic holder, first name starts with 'Priya'. Handed it in at the circulation desk.",
      type: 'found',
      category: 'ID & Cards',
      location: 'Central Library, circulation desk',
      occurredAt: daysAgo(1, 3),
      contactName: 'Library Desk Assistant',
      contactEmail: 'library.desk@example.edu',
      status: 'open',
      createdAt: daysAgo(1, 1),
    },
    {
      title: 'Olive green backpack',
      description:
        'Olive green Wildcraft backpack with a steel water bottle in the side pocket and a red keychain on the zip.',
      type: 'lost',
      category: 'Bags',
      location: 'Block C bus stop',
      occurredAt: daysAgo(2, 2),
      contactName: 'Farhan Ali',
      contactEmail: 'farhan.ali@example.edu',
      status: 'open',
      createdAt: daysAgo(1, 6),
    },
    {
      title: 'Round spectacles in a black case',
      description:
        'Thin gold-frame spectacles in a black zip case, found on a table near the juice counter. Owner has already collected them.',
      type: 'found',
      category: 'Accessories',
      location: 'Student Activity Centre',
      occurredAt: daysAgo(4, 1),
      contactName: 'Vikram Joshi',
      contactEmail: 'vikram.joshi@example.edu',
      status: 'resolved',
      resolvedAt: daysAgo(1, 4),
      createdAt: daysAgo(3, 1),
    },
    {
      title: 'Silver water bottle with blue cap',
      description:
        "Steel water bottle with a blue cap and a sticker that says 'Stay hydrated'. Reunited with its owner from Mechanical Block.",
      type: 'found',
      category: 'Other',
      location: 'Mechanical Block, Lab 2',
      occurredAt: daysAgo(3, 2),
      contactName: 'Arjun Singh',
      contactEmail: 'arjun.singh@example.edu',
      status: 'resolved',
      resolvedAt: daysAgo(1, 2),
      createdAt: daysAgo(2, 1),
    },
  ];
}
