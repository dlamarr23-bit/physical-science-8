// Built by app-source/build.mjs from app-source/server/agenda.js and content/agenda-days.json. Edit those, not this.

window.PS8Agenda = (() => {
// The daily agenda (Donny, 2026-12-31): /agenda for students, filled in from his Lesson Plans, and the preview of each
// day on /lesson-plans. These are the rules both use, so the preview is always what students get: build.mjs puts this
// file in the site's server (/api/agenda, worker.js) and in assets/agenda-rules.js (window.PS8Agenda).
//
// Nothing here has to be filled in by hand. Each link of a lesson day becomes a box: its name tidied up, a picture for
// its kind, and hidden when it looks like a teacher's copy (a Google file, a results page, a link with no name, a note,
// or something already listed that day). Each day has a learning objective and NGSS standards (agenda-days.json, by the
// lesson's id), or its topic's. What he changes in the preview is kept with the plan: on a link (ag: {t: words, s: small
// words, p: picture, u: link for students, on: shown or not}) and on a lesson (goal, std). Lessons are kept in
// school-day order and every school year uses the same list, so his changes are there again the next year.

const PE = 'https://www.nextgenscience.org/pe/';
const PRACTICES = 'https://www.nextgenscience.org/sites/default/files/resource/files/Appendix%20F%20%20Science%20and%20Engineering%20Practices%20in%20the%20NGSS%20-%20FINAL%20060513.pdf';
const MATTER = '-matter-and-its-interactions', MOTION = '-motion-and-stability-forces-and-interactions', ENERGY = '-energy',
  WAVES = '-waves-and-their-applications-technologies-information-transfer', CELLS = '-molecules-organisms-structures-and-processes',
  ECO = '-ecosystems-interactions-energy-and-dynamics', EARTH = '-earths-systems', DESIGN = '-engineering-design';

// code: [a short name, the standard's own words, the end of its address on nextgenscience.org]
const STANDARDS = Object.fromEntries(Object.entries({
  'MS-PS1-1': ['Atoms and molecules', 'Develop models to describe the atomic composition of simple molecules and extended structures.', MATTER],
  'MS-PS1-2': ['Signs of a chemical reaction', 'Analyze and interpret data on the properties of substances before and after the substances interact to determine if a chemical reaction has occurred.', MATTER],
  'MS-PS1-3': ['Synthetic materials', 'Gather and make sense of information to describe that synthetic materials come from natural resources and impact society.', MATTER],
  'MS-PS1-4': ['Particle motion and states of matter', 'Develop a model that predicts and describes changes in particle motion, temperature, and state of a pure substance when thermal energy is added or removed.', MATTER],
  'MS-PS1-5': ['Conservation of matter', 'Develop and use a model to describe how the total number of atoms does not change in a chemical reaction and thus mass is conserved.', MATTER],
  'MS-PS1-6': ['Heating and cooling with chemistry', 'Undertake a design project to construct, test, and modify a device that either releases or absorbs thermal energy by chemical processes.', MATTER],
  'MS-PS2-1': ["Newton's third law and collisions", "Apply Newton's Third Law to design a solution to a problem involving the motion of two colliding objects.", MOTION],
  'MS-PS2-2': ['Forces, mass, and motion', "Plan an investigation to provide evidence that the change in an object's motion depends on the sum of the forces on the object and the mass of the object.", MOTION],
  'MS-PS2-3': ['Electric and magnetic force strength', 'Ask questions about data to determine the factors that affect the strength of electric and magnetic forces.', MOTION],
  'MS-PS2-4': ['Gravity and mass', 'Construct and present arguments using evidence to support the claim that gravitational interactions are attractive and depend on the masses of interacting objects.', MOTION],
  'MS-PS2-5': ['Fields and forces at a distance', 'Conduct an investigation and evaluate the experimental design to provide evidence that fields exist between objects exerting forces on each other even though the objects are not in contact.', MOTION],
  'MS-PS3-1': ['Kinetic energy, mass, and speed', 'Construct and interpret graphical displays of data to describe the relationships of kinetic energy to the mass of an object and to the speed of an object.', ENERGY],
  'MS-PS3-2': ['Potential energy and position', 'Develop a model to describe that when the arrangement of objects interacting at a distance changes, different amounts of potential energy are stored in the system.', ENERGY],
  'MS-PS3-3': ['Controlling heat transfer', 'Apply scientific principles to design, construct, and test a device that either minimizes or maximizes thermal energy transfer.', ENERGY],
  'MS-PS3-4': ['Heat, matter, and temperature', 'Plan an investigation to determine the relationships among the energy transferred, the type of matter, the mass, and the change in the average kinetic energy of the particles as measured by the temperature of the sample.', ENERGY],
  'MS-PS3-5': ['Kinetic energy and energy transfer', 'Construct, use, and present arguments to support the claim that when the kinetic energy of an object changes, energy is transferred to or from the object.', ENERGY],
  'MS-PS4-1': ['Wave amplitude and energy', 'Use mathematical representations to describe a simple model for waves that includes how the amplitude of a wave is related to the energy in a wave.', WAVES],
  'MS-PS4-2': ['Waves and materials', 'Develop and use a model to describe that waves are reflected, absorbed, or transmitted through various materials.', WAVES],
  'MS-PS4-3': ['Digital and analog signals', 'Integrate qualitative scientific and technical information to support the claim that digitized signals are a more reliable way to encode and transmit information than analog signals.', WAVES],
  'MS-LS1-1': ['Living things are made of cells', 'Conduct an investigation to provide evidence that living things are made of cells; either one cell or many different numbers and types of cells.', CELLS],
  'MS-LS1-2': ['Parts of a cell', 'Develop and use a model to describe the function of a cell as a whole and ways the parts of cells contribute to the function.', CELLS],
  'MS-LS1-3': ['Body systems', 'Use argument supported by evidence for how the body is a system of interacting subsystems composed of groups of cells.', CELLS],
  'MS-LS1-6': ['Photosynthesis', 'Construct a scientific explanation based on evidence for the role of photosynthesis in the cycling of matter and flow of energy into and out of organisms.', CELLS],
  'MS-LS1-7': ['Energy from food', 'Develop a model to describe how food is rearranged through chemical reactions forming new molecules that support growth and/or release energy as this matter moves through an organism.', CELLS],
  'MS-LS2-2': ['Interactions in ecosystems', 'Construct an explanation that predicts patterns of interactions among organisms across multiple ecosystems.', ECO],
  'MS-LS2-3': ['Matter and energy in ecosystems', 'Develop a model to describe the cycling of matter and flow of energy among living and nonliving parts of an ecosystem.', ECO],
  'MS-ESS2-3': ['Plate motion', 'Analyze and interpret data on the distribution of fossils and rocks, continental shapes, and seafloor structures to provide evidence of the past plate motions.', EARTH],
  'MS-ESS2-4': ['The water cycle', "Develop a model to describe the cycling of water through Earth's systems driven by energy from the sun and the force of gravity.", EARTH],
  'MS-ESS3-3': ['Human impact on the environment', 'Apply scientific principles to design a method for monitoring and minimizing a human impact on the environment.', '-earth-and-human-activity'],
  'MS-ETS1-1': ['Defining a design problem', 'Define the criteria and constraints of a design problem with sufficient precision to ensure a successful solution, taking into account relevant scientific principles and potential impacts on people and the natural environment that may limit possible solutions.', DESIGN],
  'MS-ETS1-2': ['Comparing designs', 'Evaluate competing design solutions using a systematic process to determine how well they meet the criteria and constraints of the problem.', DESIGN],
  'MS-ETS1-4': ['Testing and improving a design', 'Develop a model to generate data for iterative testing and modification of a proposed object, tool, or process such that an optimal design can be achieved.', DESIGN],
  'Science Practice 3': ['Investigations', 'Planning and carrying out investigations.', ''],
  'Science Practice 4': ['Data', 'Analyzing and interpreting data.', ''],
  'Science Practice 5': ['Math', 'Using mathematics and computational thinking.', ''],
  'Science Practice 8': ['Information', 'Obtaining, evaluating, and communicating information.', '']
}).map(([c, [name, words, end]]) => [c, { name, words, url: end ? PE + c.toLowerCase() + end : PRACTICES }]));

// the pictures a box can have (assets/type-icons/<name>.png)
const PICTURES = ['classwork', 'reading', 'video-check', 'brainpop', 'lab', 'sim', 'practice-set', 'game', 'review-game', 'escape-room', 'live-lesson', 'self-check', 'test', 'other'];
const PICS = new Set(PICTURES);

// a topic's unit (its color on the site), chapter picture, objective and standards, from its name
const TOPICS = [
  [/safety|getting started/i, 'u0', '', 'I can work safely and follow directions in science class.', ['Science Practice 3']],
  [/cast|review|testing/i, 'u0', '', 'I can review what I have learned in science.', ['Science Practice 4']],
  [/frame/i, 'u1', 'u1-t1', 'I can use a reference point to describe motion.', ['MS-PS2-2']],
  [/speed.*graph|distance/i, 'u1', 'u1-t2', 'I can use distance and time to describe motion.', ['MS-PS2-2']],
  [/inertia|net force/i, 'u1', 'u1-t3', "I can explain how forces change an object's motion.", ['MS-PS2-2']],
  [/friction/i, 'u1', 'u1-t4', 'I can explain how friction transfers energy.', ['MS-PS2-2', 'MS-PS3-5']],
  [/mass|acceleration|collision/i, 'u1', 'u1-t5', "I can explain how mass and force affect an object's motion.", ['MS-PS2-1', 'MS-PS2-2']],
  [/kinetic/i, 'u1', 'u1-t5', 'I can explain how mass and speed affect kinetic energy.', ['MS-PS3-1']],
  [/gravity|potential/i, 'u2', 'u2-t1', 'I can explain how gravity and height affect energy.', ['MS-PS2-4', 'MS-PS3-2']],
  [/magnet|electric/i, 'u3', 'u3-t1', 'I can explain how electric and magnetic forces act at a distance.', ['MS-PS2-3', 'MS-PS2-5']],
  [/wave|light|sound/i, 'u4', 'u4-t1', 'I can describe the parts of a wave and the energy it carries.', ['MS-PS4-1']],
  [/phase/i, 'u5', 'u5-t3', 'I can explain what happens to particles during a phase change.', ['MS-PS1-4', 'MS-PS3-4']],
  [/molecular level/i, 'u5', 'u5-t2', 'I can explain how energy changes the way particles move.', ['MS-PS1-4']],
  [/heat|thermal|temperature/i, 'u5', 'u5-t1', 'I can explain how heat moves between objects.', ['MS-PS3-3', 'MS-PS3-4']],
  [/molecular comp|atom/i, 'u6', 'u6-t1', 'I can use models to describe atoms and molecules.', ['MS-PS1-1']],
  [/propert/i, 'u6', 'u6-t2', 'I can use properties to tell if a chemical reaction happened.', ['MS-PS1-2']],
  [/conservation|reaction/i, 'u6', 'u6-t3', 'I can explain why matter is conserved in a chemical reaction.', ['MS-PS1-5']],
  [/synthetic|natural/i, 'u6', 'u6-t4', 'I can explain how synthetic materials come from natural resources.', ['MS-PS1-3']]
];
function topicInfo(t) {
  const row = TOPICS.find((r) => r[0].test((t && t.name) || '')) || [null, 'u0', '', 'I can learn something new in science today.', []];
  const unit = t && /^u[0-6]$/.test(t.unit || '') ? t.unit : row[1];
  return { unit, art: unit === row[1] ? row[2] : '', goal: row[3], std: row[4] };
}

// lesson id: [objective, [standards], chapter picture]
const DAYS = {
"i55lkab1s": ["I can follow directions carefully and explain why that matters in science.",["Science Practice 8"]],
"i3ox51v1e": ["I can find my class links and explain what is expected of me in science.",["Science Practice 8"]],
"isnihq8m6": ["I can share about myself and get to know my science class.",["Science Practice 8"]],
"ixmx8v9rh": ["I can find what I need in our classroom and in Google Classroom.",["Science Practice 8"]],
"igzwewh60": ["I can explain how a growth mindset helps me learn hard things.",["Science Practice 8"]],
"iuythmpff": ["I can describe the lab safety rules and explain why each one matters.",["Science Practice 3"]],
"i2r9qr5o8": ["I can show that I am ready to work safely in the lab.",["Science Practice 3"]],
"ixaj31haz": ["I can tell if a source online is trustworthy and use it responsibly.",["Science Practice 8"]],
"iaqhaapms": ["I can identify the variables and the control in an experiment.",["Science Practice 3"]],
"in9y7wbrq": ["I can plan a fair test that answers a question.",["Science Practice 3"]],
"iqash9dvr": ["I can use a reference point to describe where something is.",[]],
"ifwv2057p": ["I can explain how motion depends on your frame of reference.",[]],
"iwgw7py4t": ["I can describe how an object's position changes compared to a reference point.",[]],
"imjc0y6jg": ["I can describe an object's position using distance, direction, and a reference point.",[]],
"i94n981rq": ["I can show what I know about position and frames of reference.",[]],
"i7n1gkixg": ["I can collect data to describe how an object moves.",["MS-PS2-2","Science Practice 4"]],
"ih9d3j4n2": ["I can use distance and time to describe an object's speed.",["MS-PS2-2","Science Practice 5"]],
"iyz3wcpy9": ["I can solve problems using distance, time, and speed.",["MS-PS2-2","Science Practice 5"]],
"ifbk1ukrv": ["I can make a distance vs. time graph from data.",["MS-PS2-2","Science Practice 4"]],
"ibdeo2sw4": ["I can use a distance vs. time graph to describe how something moved.",["MS-PS2-2","Science Practice 4"]],
"i51x188q1": ["I can read a distance vs. time graph and tell when an object is moving or stopped.",["MS-PS2-2","Science Practice 4"]],
"izw0l4goo": ["I can explain what the slope of a distance vs. time graph tells me.",["MS-PS2-2","Science Practice 4"]],
"ihgp1rt3y": ["I can match my own motion to a distance vs. time graph.",["MS-PS2-2","Science Practice 4"]],
"isyjb2tu7": ["I can calculate speed and compare speeds on a graph.",["MS-PS2-2","Science Practice 5"]],
"igjh1om7w": ["I can use a simulation to compare how fast different animals move.",["MS-PS2-2","Science Practice 4"]],
"ii821c7y8": ["I can calculate average speed and show it on a graph.",["MS-PS2-2","Science Practice 5"]],
"iv5ivn4kv": ["I can show what I know about speed and distance vs. time graphs.",["MS-PS2-2"]],
"i22np26nb": ["I can explain what inertia is and how it depends on mass.",[]],
"i15vphbnz": ["I can use Newton's laws of motion to explain how a ride works.",[]],
"i4hy2hhh8": ["I can use inertia to explain why objects keep doing what they are doing.",[]],
"iuhqnquxt": ["I can predict how an object will move when the forces on it are balanced or unbalanced.",[]],
"it2br61b0": ["I can use evidence from a lab to explain Newton's first law.",[]],
"i8b4q1066": ["I can calculate the net force on an object.",[]],
"iczxe5ajf": ["I can combine forces to find the net force and predict the motion.",[]],
"ije02o35d": ["I can make a model that shows how forces change an object's motion.",[]],
"i5vyfaqv0": ["I can use a video investigation to explain how forces and inertia affect motion.",[]],
"iwgrkzezx": ["I can show what I know about inertia and net forces.",[]],
"i5kvkb3z4": ["I can investigate how friction changes the net force on an object.",[]],
"itxrfk1rz": ["I can explain how friction changes motion energy into heat.",[]],
"ishc097bo": ["I can use data to explain how mass affects friction.",[]],
"ijeavgb8g": ["I can explain how friction can hold two objects together.",[]],
"if8n4lhda": ["I can describe the types of friction and where they happen.",[]],
"iodnhqo6w": ["I can explain how friction transfers energy between objects.",[]],
"id5b37vgh": ["I can explain how friction is used and controlled on a ride.",[]],
"i1o7cnxsd": ["I can use examples to explain when friction helps and when it gets in the way.",[]],
"i8tghle0v": ["I can plan and run a test of how friction affects speed.",[]],
"ifxxo9qtj": ["I can use my data to explain how friction affects speed.",[]],
"i7pty6g6o": ["I can show what I know about energy transfer via friction.",[]],
"iju0np4bj": ["I can investigate how an object's mass affects its motion after a collision.",["MS-PS2-2"]],
"iwj6kz4ov": ["I can explain how force, mass, and acceleration are related.",["MS-PS2-2"]],
"i1suut76p": ["I can use Newton's second law to explain how mass affects an object's motion.",["MS-PS2-2"]],
"iq5dq399s": ["I can explain how mass and speed affect an object's momentum.",["MS-PS2-2","MS-PS2-1"]],
"it148qdrt": ["I can solve problems with force, mass, and acceleration.",["MS-PS2-2","Science Practice 5"]],
"ibmngj5cm": ["I can identify the action and reaction forces when objects collide.",["MS-PS2-1"],"u1-t6"],
"i7g6pjqwy": ["I can use Newton's third law to predict the forces between two objects.",["MS-PS2-1"],"u1-t6"],
"iqv4bvhwm": ["I can use Newton's third law to explain how a rocket moves.",["MS-PS2-1"],"u1-t6"],
"ilvbsu45a": ["I can connect Newton's laws to the rockets in October Sky.",["MS-PS2-1","MS-ETS1-4"],"u1-t6"],
"i4jz665t7": ["I can explain how testing and changing a rocket design makes it better.",["MS-PS2-1","MS-ETS1-4"],"u1-t6"],
"i40rdehe6": ["I can explain action and reaction forces using a balloon.",["MS-PS2-1"],"u1-t6"],
"i634sif58": ["I can show what I know about mass, acceleration, and collisions.",["MS-PS2-1","MS-PS2-2"],"u1-t6"],
"i26dn0n9w": ["I can explain how speed affects an object's kinetic energy.",[]],
"ie2v4rvj2": ["I can investigate how mass and speed affect a collision.",["MS-PS3-1","MS-PS3-5"]],
"it1n3i1u8": ["I can use data to explain how mass affects kinetic energy.",[]],
"i0uzkefmm": ["I can calculate kinetic energy and explain why small changes in speed matter.",["MS-PS3-1","Science Practice 5"]],
"iosk5mnti": ["I can use tables and graphs to find patterns in kinetic energy.",[]],
"i3cayptpe": ["I can explain how kinetic energy changes when something speeds up, slows down, or crashes.",["MS-PS3-1","MS-PS3-5"]],
"i1udzm4nn": ["I can use kinetic energy to explain what happens in a car crash.",["MS-PS3-1","MS-PS3-5"]],
"ih6mucbd6": ["I can explain how car safety features protect people in a crash.",["MS-PS2-1","MS-PS3-5"],"u1-t6"],
"i9o52dnjn": ["I can design and test a bumper that protects a car in a crash.",["MS-PS2-1","MS-ETS1-4"],"u1-t6"],
"i30huvql3": ["I can show what I know about kinetic energy and speed.",[]],
"i6xqgd5bg": ["I can design, test, and improve a car that protects an egg in a crash.",["MS-PS2-1","MS-ETS1-2","MS-ETS1-4"],"u1-t6"],
"initjfv8z": ["I can follow directions and use evidence from a lab to explain my results.",["Science Practice 3"]],
"ilirk2bpv": ["I can describe how potential energy changes to kinetic energy on a roller coaster.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"iohvyezja": ["I can explain what makes gravitational potential energy grow or shrink.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"ia05280oq": ["I can use data from a bouncing ball to show how drop height affects its energy.",["MS-PS3-2","MS-PS3-5"],"u2-t1"],
"ilz9x3heo": ["I can use a model to track a skater's energy on a ramp.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"i7cpn10wa": ["I can explain where a moving object's energy comes from and where it goes.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"iupmltk86": ["I can explain how mass and height affect gravitational potential energy.",["MS-PS2-4","MS-PS3-2"],"u2-t1"],
"i9wjp63pl": ["I can investigate how the height of a hill affects a car's energy.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"ili6u7ybz": ["I can use evidence to explain that gravity pulls objects toward each other.",["MS-PS2-4"],"u2-t2"],
"icr7jo2cl": ["I can use gravity and energy to explain how a ride works.",["MS-PS2-4","MS-PS3-5"],"u2-t3"],
"ip7jrv9wo": ["I can show what I know about gravity and potential energy.",["MS-PS2-4","MS-PS3-2"],"u2-t2"],
"il4tsngsk": ["I can explain how magnets push and pull without touching.",["MS-PS2-3","MS-PS2-5"]],
"irewj06kc": ["I can build a circuit and describe how electricity moves through it.",["MS-PS2-3"],"u3-t2"],
"i5xlt7y5c": ["I can explain how electric charges attract and repel each other.",["MS-PS2-3","MS-PS2-5"],"u3-t2"],
"in59j02y6": ["I can describe how electricity and magnetism are connected.",["MS-PS2-3","MS-PS2-5"],"u3-t2"],
"iqc6cx6u9": ["I can follow the lab safety rules and explain why each one matters.",["Science Practice 3"]],
"i5i1bmmm4": ["I can show that I am ready to work safely in the lab.",["Science Practice 3"]],
"i8r4sy6im": ["I can model how heat moves from a warmer object to a cooler one.",["MS-PS3-4"]],
"ift1f8rc2": ["I can plan a test to find out which factors affect heat transfer.",["MS-PS3-4"]],
"ih57gmsdl": ["I can use my lab data to explain which factors affect heat transfer.",["MS-PS3-4"]],
"img7lgzqo": ["I can predict which way heat will flow and when it will stop.",["MS-PS3-4"]],
"i7lp0u271": ["I can explain the difference between heat and temperature.",["MS-PS3-4"]],
"i8sgrw4t1": ["I can explain how heat moves by conduction, convection, and radiation.",[]],
"incposceq": ["I can describe examples of conduction, convection, and radiation.",[]],
"icauqx86m": ["I can compare the three ways that heat moves.",[]],
"isaq1nfxk": ["I can use evidence to explain how thermal energy moves between objects.",[]],
"ifrzeab70": ["I can explain why some materials transfer heat better than others.",[]],
"iupmdd9le": ["I can show what I know about energy transfer and temperature.",[]],
"i798e3esw": ["I can describe how particles move in a solid, a liquid, and a gas.",[]],
"i5wv9k2lb": ["I can measure mass and volume to find density.",["MS-PS1-4","Science Practice 5"]],
"iu9d39slh": ["I can use density to compare different materials.",["MS-PS1-4","Science Practice 5"]],
"ilpdmjx7a": ["I can sort matter by its state and describe the particles in each one.",[]],
"ih390fmmz": ["I can organize what I know about the states of matter.",[]],
"ibjx7ibke": ["I can explain how adding or removing heat changes the way particles move.",[]],
"icjkoyag1": ["I can explain how energy from the sun moves water through the water cycle.",["MS-PS1-4","MS-ESS2-4"]],
"isijwquum": ["I can use particle motion to explain why a solid melts.",[]],
"ikror96c8": ["I can use density to explain why objects sink or float.",["MS-PS1-4","Science Practice 5"]],
"i6q7337w1": ["I can show what I know about changes in energy at the molecular level.",[]],
"iceuh65bn": ["I can use a model to show what particles do during a phase change.",[]],
"inpsm5i2a": ["I can use temperature data to find the freezing point of a substance.",[]],
"ike7u52r4": ["I can describe the states of matter using pictures and examples.",[]],
"i5ubstlv2": ["I can explain evaporation and condensation using particle motion.",[]],
"ipg8tnkqr": ["I can explain how energy changes a substance from one state to another.",[]],
"i47anuqe3": ["I can use data to find the boiling point of water.",[]],
"i97fun7oe": ["I can read a phase change graph and explain why the temperature stays flat.",[]],
"izvaj1foz": ["I can use a simulation to explain how temperature, pressure, and volume of a gas are related.",[]],
"izz9jrbvf": ["I can show what I know about phase changes and energy transfer.",[]],
"iuu41w38z": ["I can use gas particles to explain what happens in a vacuum.",["MS-PS1-4"]],
"i96ers362": ["I can describe how the periodic table is organized.",[]],
"irjj1gmdo": ["I can build models of molecules from atoms.",[]],
"izzhrrysm": ["I can use models to tell atoms, molecules, and compounds apart.",[]],
"imh5c9vgq": ["I can count the atoms in a model of a molecule.",[]],
"i3tw1sfms": ["I can explain how scientists discovered the elements.",["MS-PS1-1","Science Practice 8"]],
"i42i45uba": ["I can describe how ideas about the elements changed with new evidence.",["MS-PS1-1","Science Practice 8"]],
"iu6hscgfa": ["I can model an atom using its protons, neutrons, and electrons.",[]],
"iv6wekyac": ["I can use a simulation to build molecules and describe their parts.",[]],
"i90cbka53": ["I can describe the parts of an atom and what each one does.",[]],
"iylhqtc6m": ["I can use the periodic table to find an atom's protons, neutrons, and electrons.",[]],
"igf1yy45t": ["I can explain how atoms join to make molecules.",[]],
"i8jrwomzl": ["I can show what I know about molecular composition.",[]],
"iohp8zrhd": ["I can use evidence to tell if a chemical reaction happened.",[]],
"ibwhlqbv1": ["I can show what I have learned this year on the benchmark test.",["Science Practice 4"]],
"i80m70era": ["I can test how temperature affects the speed of a chemical reaction.",["MS-PS1-2","MS-PS1-5"]],
"iv1556oeq": ["I can use the pH scale to tell acids and bases apart.",[]],
"iuyk2njlb": ["I can tell if a reaction gives off heat or takes it in.",["MS-PS1-6","MS-PS3-3"]],
"i2xev3o0f": ["I can use evidence from a demonstration to explain a chemical change.",[]],
"ikhqx473m": ["I can use data to compare reactions that heat up and cool down.",["MS-PS1-2","MS-PS1-6"]],
"ieuqmtvp2": ["I can use properties to identify a substance.",[]],
"ixnyhx05o": ["I can tell the difference between a physical change and a chemical change.",[]],
"idq7nwz73": ["I can describe the chemical properties of matter.",[]],
"idcd7x5z8": ["I can use evidence to decide if a change is physical or chemical.",[]],
"ipvq35i2m": ["I can show what I know about physical and chemical properties.",[]],
"iztm6fr6z": ["I can explain why mass stays the same in a chemical reaction.",[]],
"i77j2t518": ["I can describe what happens to atoms during a chemical reaction.",[]],
"izky27jby": ["I can count the number of atoms in a chemical formula.",[]],
"ixag73det": ["I can balance a chemical equation.",[]],
"i1e8yg6jy": ["I can use data to show that mass is conserved in a reaction.",[]],
"irf920bvg": ["I can explain what makes a chemical reaction speed up or slow down.",["MS-PS1-2","MS-PS1-5"]],
"i6znz486i": ["I can use models to show that atoms are conserved in a reaction.",[]],
"iy02hmz4p": ["I can use evidence from a demonstration to explain conservation of mass.",[]],
"its9vdj5i": ["I can balance chemical equations and explain why they must balance.",[]],
"ib105o7vv": ["I can use evidence from a flame test to identify an element.",["MS-PS1-2"]],
"i21vy5qmh": ["I can use chemistry to investigate what happened to the Hindenburg.",["MS-PS1-2","MS-PS1-5"]],
"ik4t9tjic": ["I can show what I know about conservation of matter.",[]],
"iiy76txo0": ["I can describe the parts of a cell and what each part does.",["MS-LS1-1","MS-LS1-2"]],
"ilf2ltk58": ["I can explain how photosynthesis and cellular respiration are connected.",["MS-LS1-6","MS-LS1-7"]],
"iuhkrywwv": ["I can describe how carbon and nitrogen cycle through an ecosystem.",["MS-LS2-3"]],
"igzxigssy": ["I can explain how energy moves through a food chain.",["MS-LS2-3","MS-ESS2-3"]],
"ixxb481ew": ["I can show what I know on the California Science Test.",["Science Practice 4"]],
"inyh60cv0": ["I can explain why fine dust can burn so quickly.",["MS-PS1-2"]],
"iea25jzs0": ["I can show what I know on the California Science Test.",["Science Practice 4"]],
"iz2kuibux": ["I can compare how alkali metals react with water.",["MS-PS1-2"]],
"i0m2u2dh6": ["I can describe how living things interact in an ecosystem.",["MS-LS2-2","MS-LS2-3"]],
"i2poplzqu": ["I can show what I know on the California Science Test.",["Science Practice 4"]],
"ix9pr3ibj": ["I can describe what a wave is and what it carries.",[]],
"i8mt2wv3i": ["I can explain how a wave's amplitude is related to its energy.",[]],
"iuvix0ou2": ["I can make waves and measure their parts.",[]],
"iih5mih5i": ["I can calculate the speed of a wave.",["MS-PS4-1","Science Practice 5"]],
"ilmryll66": ["I can use evidence to explain how a wave moves through a slinky.",[]],
"i47gnwxvy": ["I can model how light bends when it enters a new material.",["MS-PS4-2"],"u4-t2"],
"i7vtqnkzy": ["I can compare the waves in the electromagnetic spectrum.",["MS-PS4-1","MS-PS4-2"],"u4-t2"],
"i65qmtuys": ["I can show what I know about waves.",["MS-PS4-1","MS-PS4-2"]],
"ia38b5uw9": ["I can describe how plastic affects the ocean.",["MS-PS1-3","MS-ESS3-3"]],
"i3fjejg0l": ["I can explain how synthetic materials are made and used.",[]],
"ikykbvfhe": ["I can compare renewable and nonrenewable resources.",["MS-PS1-3","MS-ESS3-3"]],
"ivyxppneb": ["I can compare natural and synthetic materials.",[]],
"ircvli1ou": ["I can research a synthetic material and the natural resource it comes from.",["MS-PS1-3","Science Practice 8"]],
"ih7g28abk": ["I can use reliable sources to explain how a synthetic material affects people.",["MS-PS1-3","Science Practice 8"]],
"iabua8jvg": ["I can share what I learned about a synthetic material.",["MS-PS1-3","Science Practice 8"]],
"itqv0j4nm": ["I can look back on what I learned in science this year.",["Science Practice 8"]],
"iawhjskgk": ["I can finish the year strong and check my grades.",["Science Practice 8"]]
};

/* ---------- what he changed in the preview, each part checked ---------- */
const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const link = (v) => { const u = typeof v === 'string' ? v.trim().slice(0, 2000) : ''; return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };
function cleanAg(a) {
  if (!a || typeof a !== 'object') return null;
  const out = {};
  if (str(a.t, 160)) out.t = str(a.t, 160);
  if (str(a.s, 160)) out.s = str(a.s, 160);
  if (PICS.has(a.p)) out.p = a.p;
  if (link(a.u)) out.u = link(a.u);
  if (typeof a.on === 'boolean') out.on = a.on;
  return Object.keys(out).length ? out : null;
}
function cleanDay(l) { // the objective and standards he changed on a lesson
  const out = {};
  if (str(l && l.goal, 400)) out.goal = str(l.goal, 400);
  if (l && Array.isArray(l.std)) out.std = l.std.filter((c, i, all) => Object.hasOwn(STANDARDS, c) && all.indexOf(c) === i).slice(0, 6);
  return out;
}

/* ---------- a link as a box ---------- */
const BRANDS = [[/edpuzzle/i, 'Edpuzzle'], [/quizlet/i, 'Quizlet'], [/kahoot/i, 'Kahoot'], [/gimkit/i, 'Gimkit'], [/blooket/i, 'Blooket'], [/\bixl\b/i, 'IXL'], [/brain\s?pop/i, 'BrainPOP'], [/wayground|quizizz/i, 'Review']];
const hostOf = (u) => { const m = /^https?:\/\/([^/?#]+)/i.exec(u || ''); return m ? m[1].toLowerCase() : ''; };
const tidy = (s) => s.replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-\u2013\u2014:|,]+|[\s\-\u2013\u2014:|,]+$/g, '').replace(/\s*\u2014\s*/g, ': ');
function boxName(it) {
  let s = tidy(String(it.t || '').replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu, ' ')
    .replace(/\.(mp4|mkv|mov|pdf)\b/gi, ' ').replace(/\|\s*\d+\w{0,2}( grade.*)?$/i, ' ').replace(/\bPear\s?(Assessment|Deck)\b/gi, ' '));
  const host = hostOf(it.u), brand = BRANDS.find((b) => b[0].test(host)) || BRANDS.find((b) => b[0].test(s));
  if (!brand || /youtu/.test(host)) return s;
  const rest = tidy(s.replace(new RegExp(brand[0].source, 'gi'), ' ')).replace(/^\((.*)\)$/, '$1');
  return !rest || rest.toLowerCase() === brand[1].toLowerCase() ? brand[1] : brand[1] + ': ' + rest.replace(/^review\s*[-:]\s*/i, '');
}
function pictureOf(it, name) {
  const host = hostOf(it.u), u = it.u || '';
  if (/youtu|edpuzzle/.test(host)) return 'video-check';
  if (/gimkit|blooket|kahoot/.test(host)) return 'game';
  if (/quizlet|ixl\.com|classroom\.google/.test(host) || /pages\.dev\/flashcards/.test(u)) return 'practice-set';
  if (/wayground|quizizz/.test(host)) return 'review-game';
  if (/brainpop/i.test(name) || /brainpop/.test(host)) return 'brainpop';
  if (/escape room/i.test(name)) return 'escape-room';
  if (/\b(test|benchmark)\b/i.test(name)) return 'test';
  if (/\blab\b/i.test(name)) return 'lab';
  if (/\bsim(ulation)?\b|phet|skate park/i.test(name) || /phet\.colorado|sites\.google/.test(host)) return 'sim';
  if (/article|reading/i.test(name)) return 'reading';
  const kind = (/[?&]kind=([a-z-]+)/.exec(u) || [])[1];
  if (PICS.has(kind)) return kind;
  return /peardeck|edulastic/.test(host) ? 'self-check' : 'other';
}
// Pages that only open for the teacher, or that would show the answers: the box has words, and no link, unless he adds one.
const teacherPage = (u) => /gimkit\.com\/(view|edit)|dashboard\.blooket\.com|create\.kahoot\.it|(peardeck|edulastic)\.com\/author|(wayground|quizizz)\.com\/(activity\/)?admin|classroom\.google\.com\/.*copy_preview/i.test(u);

// Every link of a lesson, in order: {id, t, s, p, u, on, why: the reason it starts hidden, auto: on before he changed it, own: the plain words}
function boxesOf(lesson) {
  const seen = new Set();
  return ((lesson && lesson.items) || []).map((it) => {
    const ag = cleanAg(it.ag) || {}, name = boxName(it), u = link(it.u);
    let why = '';
    if (!u) why = 'a note';
    else if (/(docs|drive|script)\.google\.com|forms\.gle|kami\.app/.test(hostOf(u))) why = 'Google file';
    else if (/pages\.dev\/(launchpad|lesson-plans|pass\/tests)/.test(u)) why = 'results page';
    else if (!String(it.t || '').trim() || !name || name === 'YouTube') why = 'no name';
    else if (seen.has(name.toLowerCase()) || seen.has(u)) why = 'already listed';
    const on = typeof ag.on === 'boolean' ? ag.on : !why;
    if (on) { seen.add(name.toLowerCase()); if (u) seen.add(u); }
    const own = name || 'Assignment';
    return { id: it.id, t: ag.t || own, s: ag.s || '', p: ag.p || pictureOf(it, name), u: ag.u || (teacherPage(u) ? '' : u), on, why, auto: !why, own, noLink: !ag.u && Boolean(u) && teacherPage(u) };
  });
}
function dayOf(plan, lesson) {
  const topic = (plan.topics || []).find((t) => t.id === lesson.topic), info = topicInfo(topic), own = cleanDay(lesson);
  const pre = Object.hasOwn(DAYS, lesson.id) ? DAYS[lesson.id] : null;
  const art = (pre && pre[2] && pre[2].startsWith(info.unit) && pre[2]) || info.art || (info.unit === 'u0' ? '' : info.unit);
  return { topic: topic ? topic.name : '', unit: info.unit, art, goal: own.goal || (pre && pre[0]) || info.goal, std: own.std || (pre && pre[1].length ? pre[1] : info.std),
    boxes: boxesOf(lesson), changed: Boolean(own.goal || own.std || ((lesson.items || []).some((it) => cleanAg(it.ag)))) };
}

/* ---------- which day is which ---------- */
const at = (d) => new Date(d + 'T00:00:00Z');
const next = (d) => new Date(at(d).getTime() + 864e5).toISOString().slice(0, 10);
// The dates of the first n school days of a school year: weekdays, without the days off, up to the last day of school.
function schoolDays(cal, n) {
  const out = [], off = (cal.off || []);
  for (let d = cal.first, g = 0; out.length < n && g < 500 && (!cal.last || d <= cal.last); d = next(d), g++) {
    const w = at(d).getUTCDay();
    if (w && w < 6 && !off.some((o) => o.a <= d && d <= o.b)) out.push(d);
  }
  return out;
}
// What a student's page is sent: this school year's days up to today and nothing later, and only the boxes that are on.
function agendaFor(plan, today) {
  const years = Object.keys(plan.cal).sort(), year = years.filter((y) => plan.cal[y].first <= today).pop() || years[0], cal = plan.cal[year];
  const dates = schoolDays(cal, plan.lessons.length);
  const days = dates.filter((d) => d <= today).map((d, i) => {
    const o = dayOf(plan, plan.lessons[i]);
    return { d, topic: o.topic, unit: o.unit, art: o.art, goal: o.goal, std: o.std,
      items: o.boxes.filter((b) => b.on).map((b) => { const x = { t: b.t, p: b.p }; if (b.s) x.s = b.s; if (b.u) x.u = b.u; return x; }) };
  });
  return { today, first: cal.first, last: cal.last || '', next: dates.find((d) => d > today) || '', off: (cal.off || []).map((o) => ({ a: o.a, b: o.b, t: o.t })), days };
}

return { STANDARDS, PICTURES, topicInfo, cleanAg, cleanDay, boxName, boxesOf, dayOf, schoolDays, agendaFor };
})();
