const guides = {
  whoAssistive: {
    title: 'WHO fact sheet: Assistive technology',
    url: 'https://www.who.int/news-room/fact-sheets/detail/assistive-technology',
    publisher: 'World Health Organization'
  },
  whoGuidelines: {
    title: 'WHO releases new wheelchair provision guidelines',
    url: 'https://www.who.int/news/item/05-06-2023-who-releases-new-wheelchair-provision-guidelines',
    publisher: 'World Health Organization'
  },
  whoReport: {
    title: 'Global Report on Assistive Technology (2022)',
    url: 'https://www.who.int/publications/i/item/9789240049451',
    publisher: 'WHO & UNICEF'
  }
};

export const resources = [
  {
    id: 'manual',
    category: 'manual',
    name: 'Manual Wheelchairs',
    image: '/resources/manual.svg',
    description: 'Chairs propelled by the user or a caregiver. WHO identifies wheelchairs as assistive products that can improve mobility, access and participation when they are appropriately fitted and provided.',
    features: ['User- or caregiver-propelled', 'Usually lower maintenance than powered chairs', 'Fit, posture and pressure management must be assessed individually'],
    suitableFor: ['Users with sufficient upper-body strength, or users with a caregiver', 'Everyday mobility where terrain and distances are manageable'],
    mobilityConsiderations: ['Kerbs, steep gradients, soft ground and long distances can increase effort', 'A professional seating assessment is important for comfort and pressure relief'],
    battery: { available: false, summary: 'No battery in a standard manual wheelchair.' },
    sensorsBluetooth: 'Not assumed. Add-on modules exist, but compatibility must be confirmed from the specific manufacturer documentation.',
    guides: [guides.whoAssistive, guides.whoGuidelines]
  },
  {
    id: 'powered',
    category: 'powered',
    name: 'Electric / Powered Wheelchairs',
    image: '/resources/powered.svg',
    description: 'Battery-powered chairs controlled by a joystick or other approved input. WHO guidance emphasises that wheelchair provision should match the user, environment and service support available.',
    features: ['Motorised propulsion', 'Control interface varies by model and user needs', 'Requires charging, maintenance and safe transport planning'],
    suitableFor: ['Users who cannot safely or efficiently propel a manual chair', 'Longer distances where supported by infrastructure'],
    mobilityConsiderations: ['Width, turning radius, kerbs and ramps must be checked against the model', 'Battery range, charging access and weight affect travel planning'],
    battery: { available: true, summary: 'Rechargeable battery system. Capacity, range and charging time vary by model — verify with the manufacturer.' },
    sensorsBluetooth: 'Only where explicitly documented by the device manufacturer. Do not assume app or sensor support.',
    guides: [guides.whoAssistive, guides.whoGuidelines, guides.whoReport]
  },
  {
    id: 'folding',
    category: 'folding',
    name: 'Folding Wheelchairs',
    image: '/resources/folding.svg',
    description: 'Frames designed to fold or collapse for transport and storage. They may be manual or powered; the exact mechanism and folded dimensions differ widely between products.',
    features: ['Designed for transport and storage', 'Manual and powered variants exist', 'Folding method, weight and folded size are model-specific'],
    suitableFor: ['Users who travel frequently by car, taxi, train or aircraft', 'Homes or workplaces with limited storage'],
    mobilityConsiderations: ['Folding frames can have different ride characteristics from rigid frames', 'Confirm that the folded chair can be lifted safely by whoever will transport it'],
    battery: { available: false, summary: 'Manual folding chairs have no battery. Powered folding chairs use model-specific rechargeable batteries.' },
    sensorsBluetooth: 'Not assumed. Check the exact product documentation before relying on any digital feature.',
    guides: [guides.whoAssistive, guides.whoGuidelines]
  },
  {
    id: 'standing',
    category: 'standing',
    name: 'Standing Wheelchairs',
    image: '/resources/standing.svg',
    description: 'Chairs that can support the user in a standing position using a powered or manual mechanism. Standing may support specific health, social or functional goals when assessed by a qualified professional.',
    features: ['Supported standing function', 'Usually powered, with model-specific controls', 'Requires training and careful transfer planning'],
    suitableFor: ['Users whose clinical and mobility goals include supported standing', 'Environments with enough clear space for the standing mechanism'],
    mobilityConsiderations: ['Additional width, length and weight may affect doorways and ramps', 'Safe use depends on correct setup, strapping and user assessment'],
    battery: { available: true, summary: 'Most standing chairs are powered and use rechargeable batteries; verify range and charge cycles with the manufacturer.' },
    sensorsBluetooth: 'Not assumed. Any app or sensor integration must be documented for the exact model.',
    guides: [guides.whoAssistive, guides.whoGuidelines]
  },
  {
    id: 'all_terrain',
    category: 'all_terrain',
    name: 'All-Terrain Wheelchairs',
    image: '/resources/all-terrain.svg',
    description: 'Chairs built with larger or specialised wheels and suspension for uneven surfaces. They can expand access to outdoor environments but still have limits depending on slope, surface and chair specification.',
    features: ['Larger wheels or tracks depending on design', 'Increased stability on uneven ground', 'Often heavier and wider than standard chairs'],
    suitableFor: ['Outdoor paths, parks and some unpaved surfaces', 'Users who need more capability than a standard chair on rough ground'],
    mobilityConsiderations: ['door widths, transport and pavement surfacing still need checking', 'Never assume a chair can cross open drains, deep water or unsafe crossings'],
    battery: { available: false, summary: 'Manual all-terrain chairs have no battery; powered variants use model-specific batteries.' },
    sensorsBluetooth: 'Not assumed. Verification against manufacturer documentation is required.',
    guides: [guides.whoAssistive, guides.whoReport]
  },
  {
    id: 'sports',
    category: 'sports',
    name: 'Sports Wheelchairs',
    image: '/resources/sports.svg',
    description: 'Purpose-built chairs for activities such as basketball, racing or tennis. Design priorities differ from everyday chairs and vary between sports and governing-body rules.',
    features: ['Sport-specific geometry and wheels', 'Lightweight construction in many designs', 'Not generally intended for everyday pavement use'],
    suitableFor: ['Recreational or competitive sport', 'Users following sport-specific safety and equipment guidance'],
    mobilityConsiderations: ['Often not suitable for kerbs, crowded streets or public transport without adaptation', 'Check the rules and safety requirements of the relevant sport'],
    battery: { available: false, summary: 'Generally manual and battery-free; powered sports equipment is a separate category.' },
    sensorsBluetooth: 'Not assumed. Timing or telemetry systems are sport- and device-specific.',
    guides: [guides.whoAssistive, guides.whoReport]
  },
  {
    id: 'specialized',
    category: 'specialized',
    name: 'Specialized Wheelchairs',
    image: '/resources/specialized.svg',
    description: 'A broad group that includes paediatric chairs, tilt-and-recline systems, custom seating and chairs designed for specific clinical needs. Detailed specifications must come from the provider and manufacturer.',
    features: ['Highly individual configuration', 'May include tilt, recline or custom seating', 'Professional assessment is essential'],
    suitableFor: ['Users with complex postural, pressure or growth-related needs', 'Situations where standard chairs do not meet assessed requirements'],
    mobilityConsiderations: ['Size and weight can affect transport and home access', 'Adjustments should be made by trained personnel'],
    battery: { available: false, summary: 'Depends on the configuration. Powered tilt/recline systems use model-specific batteries.' },
    sensorsBluetooth: 'Not assumed. Confirm every claimed feature against the exact device documentation.',
    guides: [guides.whoAssistive, guides.whoGuidelines, guides.whoReport]
  }
];

export const resourceSources = [guides.whoAssistive, guides.whoGuidelines, guides.whoReport];
