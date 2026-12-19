/* Original curated English sense groups. Format: part of speech | sense | related alternatives | opposites. */
const thesaurusData=`
verb|greet someone on arrival|welcome;greet;receive;salute;meet;embrace|reject;shun;turn away
adjective|pleasant or gladly accepted|welcome;appreciated;desired;agreeable;pleasing;wanted|unwelcome;unwanted
noun|greeting or reception|welcome;greeting;reception;salutation;hospitality|rejection;farewell
verb|approve of or accept an idea|welcome;embrace;accept;endorse;encourage|oppose;reject
adjective|of a high standard|good;excellent;fine;superb;exceptional;first-rate;outstanding|poor;inferior
adjective|morally right|good;honest;ethical;upright;virtuous;principled|wicked;dishonest
adjective|low in quality|bad;poor;inferior;substandard;unsatisfactory;awful|excellent;superior
adjective|great in size|big;large;huge;enormous;immense;vast;gigantic;massive|small;tiny
adjective|small in size|small;little;tiny;minute;miniature;compact;petite|large;enormous
adjective|moving rapidly|fast;quick;rapid;swift;speedy;brisk;fleet|slow;sluggish
adjective|moving without speed|slow;sluggish;leisurely;gradual;unhurried|fast;rapid
adjective|feeling pleasure|happy;glad;joyful;cheerful;delighted;pleased;elated;content|sad;unhappy
adjective|feeling sorrow|sad;unhappy;dejected;melancholy;gloomy;downcast;miserable|joyful;cheerful
adjective|feeling anger|angry;furious;irate;indignant;annoyed;irritated;enraged|calm;pleased
adjective|having intelligence|smart;clever;intelligent;bright;sharp;astute;perceptive|foolish;unintelligent
adjective|pleasing in appearance|beautiful;lovely;gorgeous;stunning;attractive;elegant;exquisite|ugly;unattractive
adjective|of great significance|important;significant;essential;vital;crucial;major;consequential|trivial;minor
adjective|holding attention|interesting;engaging;fascinating;intriguing;compelling;absorbing|dull;boring
adjective|pleasant in manner|nice;kind;friendly;pleasant;amiable;affable;courteous|rude;unkind
adjective|requiring effort|hard;difficult;challenging;demanding;arduous;tough;taxing|easy;simple
adjective|easy to understand or perform|easy;simple;straightforward;uncomplicated;manageable|difficult;complex
adjective|recently made or introduced|new;fresh;recent;novel;innovative;modern|old;outdated
adjective|having existed a long time|old;aged;ancient;elderly;long-standing;venerable|new;young
adjective|having physical power|strong;powerful;mighty;robust;sturdy;muscular|weak;frail
adjective|lacking strength|weak;frail;feeble;fragile;delicate;powerless|strong;robust
verb|provide help|help;assist;aid;support;facilitate;lend a hand|hinder;obstruct
verb|express in words|say;state;declare;express;utter;remark;articulate|withhold;conceal
verb|move on foot|walk;stroll;stride;amble;wander;saunter;trek|stay;stop
verb|move quickly on foot|run;sprint;dash;race;bolt;hurry|walk;stop
verb|manage an operation|run;manage;operate;direct;administer;supervise|neglect
verb|direct one's eyes at something|look;gaze;glance;peer;observe;view;watch|ignore;overlook
verb|perceive visually|see;notice;spot;observe;discern;detect;perceive|miss;overlook
verb|create something|make;create;produce;build;construct;manufacture;fashion|destroy;demolish
verb|make practical use of|use;employ;apply;utilize;implement;operate
verb|make something visible or clear|show;display;reveal;demonstrate;exhibit;illustrate|hide;conceal
verb|begin an activity|start;begin;commence;initiate;launch;inaugurate|end;finish
verb|bring to an end|finish;complete;conclude;end;finalize;wrap up|begin;start
verb|consider mentally|think;reflect;ponder;consider;contemplate;reason|ignore;disregard
verb|believe something is likely|think;believe;suppose;assume;expect;reckon|doubt
verb|desire something|want;wish;desire;long for;crave|reject;dislike
verb|require something|need;require;necessitate;depend on|dispense with
verb|seek information|ask;inquire;enquire;question;query;consult|answer;reply
verb|respond to a question|answer;reply;respond;address;retort|ask;question
verb|alter something|change;modify;alter;adjust;revise;transform;adapt|preserve;maintain
noun|a thought or proposal|idea;concept;notion;thought;suggestion;proposal;plan
noun|a written or spoken account|story;tale;narrative;account;chronicle;anecdote
noun|someone who learns|student;pupil;learner;scholar;trainee;apprentice
noun|someone who teaches|teacher;educator;instructor;tutor;mentor;trainer
noun|a difficulty to overcome|problem;difficulty;challenge;issue;obstacle;complication
noun|what follows an action|result;outcome;consequence;effect;conclusion
adjective|easy to understand|clear;plain;explicit;lucid;intelligible;unambiguous|unclear;ambiguous
adjective|transparent or unobstructed|clear;transparent;unclouded;unobstructed|cloudy;opaque
adjective|large in number|many;numerous;countless;abundant;ample|few;scarce
adverb|to a high degree|very;extremely;highly;remarkably;exceptionally;particularly
adverb|in truth|really;truly;actually;genuinely;indeed
adverb|in addition|also;additionally;furthermore;moreover;likewise
conjunction|introducing a contrast|but;yet;although;however;nevertheless
verb|produce written words|write;compose;draft;author;record;pen|erase;delete
verb|look at written information|read;peruse;study;examine;review;scan
verb|gain knowledge or skill|learn;study;discover;master;acquire;absorb|forget
noun|effort or activity|work;labour;effort;task;employment;occupation
verb|function as intended|work;function;operate;perform;run|fail;malfunction
adjective|giving enjoyment|fun;enjoyable;entertaining;amusing;delightful|boring;tedious
adjective|making little sound|quiet;silent;peaceful;still;hushed;muted|noisy;loud
adjective|making much sound|loud;noisy;deafening;booming;thunderous|quiet;silent
adjective|feeling fear|scared;afraid;frightened;terrified;alarmed;fearful|brave;fearless
adjective|unusual or unexpected|strange;odd;unusual;peculiar;unfamiliar;weird;eccentric|ordinary;normal
adjective|showing courage|brave;courageous;bold;valiant;fearless;heroic|cowardly;timid
adjective|low in temperature|cold;chilly;cool;freezing;frigid;icy|hot;warm
adjective|high in temperature|hot;warm;heated;scorching;sweltering|cold;cool
adjective|full of light|bright;luminous;radiant;brilliant;shining;vivid|dark;dim
adjective|lacking light|dark;dim;shadowy;gloomy;unlit;dusky|bright;light
noun|a place to live|house;home;residence;dwelling;abode;lodging
verb|make a choice|choose;select;pick;elect;opt for;decide on
verb|discover the location of|find;locate;discover;identify;uncover;detect|lose;misplace
verb|communicate by speaking|talk;speak;converse;chat;discuss;communicate|listen
verb|understand meaning|understand;comprehend;grasp;appreciate;recognize;interpret|misunderstand
verb|make meaning clear|explain;clarify;elucidate;describe;illustrate;interpret|confuse;obscure
verb|make better|improve;enhance;refine;upgrade;strengthen;develop;polish|worsen;degrade
verb|let something happen|allow;permit;authorize;enable;consent to|forbid;prohibit
verb|transfer to another person|give;provide;offer;grant;present;donate;supply|take;receive
verb|obtain possession of|get;obtain;acquire;receive;secure;gain|lose;give
adjective|as much as needed|enough;sufficient;adequate;ample|insufficient;inadequate
adjective|free from error|correct;accurate;right;valid;precise;exact|incorrect;wrong
adjective|containing an error|wrong;incorrect;mistaken;inaccurate;erroneous|right;correct
verb|show approval|praise;commend;applaud;celebrate;congratulate;compliment|criticize;condemn
verb|gently offer guidance|advise;counsel;recommend;suggest;guide;instruct
verb|say no to an offer|decline;refuse;reject;dismiss;turn down|accept;welcome
verb|agree to receive|accept;receive;take;embrace;approve|reject;decline
adjective|showing appreciation|grateful;thankful;appreciative;obliged|ungrateful;thankless
verb|express appreciation|thank;acknowledge;appreciate;recognize
adjective|showing kindness to guests|welcoming;hospitable;friendly;inviting;warm;cordial|hostile;unwelcoming
adjective|not desired or invited|unwelcome;unwanted;undesired;uninvited;objectionable|welcome;desired
noun|a person visiting|guest;visitor;caller;invitee;patron|host
noun|a person who receives guests|host;hostess;organizer;entertainer|guest
verb|ask someone to attend|invite;request;ask;welcome;summon
noun|an opportunity to do something|chance;opportunity;occasion;opening;possibility
noun|a course of action|method;approach;technique;procedure;strategy;process
noun|a planned sequence of actions|plan;strategy;scheme;program;programme;outline;proposal
noun|an intended result|goal;aim;objective;target;purpose;ambition
noun|reason something exists|purpose;function;role;intention;objective
noun|the reason for a result|cause;reason;source;origin;factor|effect;result
noun|a choice made|decision;choice;selection;resolution;determination
noun|a change or modification|change;alteration;adjustment;revision;modification;transformation
verb|help someone succeed|encourage;support;motivate;inspire;empower;reassure|discourage;deter
verb|make someone lose confidence|discourage;deter;dishearten;demoralize|encourage;inspire
verb|give reasons to influence someone|persuade;convince;influence;urge;induce|dissuade
verb|express disagreement|disagree;object;oppose;dissent;contest|agree;consent
verb|share the same opinion|agree;concur;assent;consent;approve|disagree;object
noun|a discussion with differing views|argument;debate;dispute;disagreement;controversy
noun|evidence used to support an idea|evidence;proof;testimony;confirmation;support
verb|inspect closely|examine;inspect;review;scrutinize;analyze;analyse;investigate
verb|judge the quality of|evaluate;assess;appraise;estimate;judge;rate
verb|determine how things are alike|compare;contrast;relate;juxtapose
verb|find differences|distinguish;differentiate;contrast;discriminate
verb|give a short account|summarize;summarise;outline;condense;recap;abstract
verb|give further detail|elaborate;expand;develop;explain;amplify|condense;abbreviate
verb|make shorter|shorten;abbreviate;condense;compress;truncate|lengthen;expand
verb|put in order|organize;organise;arrange;sort;classify;structure;coordinate|disorganize;scatter
verb|put items together|combine;merge;unite;integrate;join;blend|separate;divide
verb|divide into parts|separate;divide;split;partition;segment|unite;combine
verb|put something in another place|move;shift;transfer;relocate;transport|keep;remain
verb|bring together a group|collect;gather;assemble;accumulate;compile|scatter;disperse
verb|keep for future use|save;store;preserve;retain;conserve|discard;waste
verb|remove something unwanted|remove;eliminate;delete;discard;exclude;erase|add;include
verb|put something in|add;insert;include;append;attach;incorporate|subtract;remove
verb|repair damage|fix;repair;mend;restore;rectify;correct|break;damage
verb|damage or destroy|break;shatter;fracture;smash;rupture|repair;mend
verb|make something safer|protect;defend;guard;shield;safeguard;secure|endanger;expose
verb|minimize risk|prevent;avert;avoid;forestall;stop|cause;enable
verb|keep away from|avoid;evade;shun;elude;sidestep|approach;seek
verb|move toward|approach;advance;near;come closer|retreat;withdraw
verb|move away|leave;depart;exit;withdraw;retreat|arrive;enter
verb|come to a place|arrive;reach;enter;appear;come|depart;leave
verb|stay in a place or state|remain;stay;linger;persist;continue|leave;depart
verb|keep going|continue;proceed;persist;carry on;resume|stop;cease
verb|end an action|stop;cease;halt;discontinue;terminate|start;continue
verb|delay an activity|delay;postpone;defer;put off;stall|advance;expedite
verb|make faster|accelerate;speed up;hasten;expedite;quicken|slow;decelerate
verb|increase in size or amount|grow;expand;increase;develop;enlarge;rise|shrink;decrease
verb|decrease in size or amount|shrink;reduce;decrease;diminish;contract;lessen|grow;expand
verb|make a measurement|measure;gauge;calculate;quantify;determine
verb|work out a numerical result|calculate;compute;evaluate;figure out;reckon
verb|give an approximate value|estimate;approximate;assess;gauge
verb|tell what may happen|predict;forecast;anticipate;project;foresee
verb|confirm that something is true|verify;check;validate;confirm; substantiate|disprove;invalidate
verb|demonstrate something is false|disprove;refute;rebut;invalidate|prove;confirm
verb|introduce something to others|present;introduce;demonstrate;showcase;exhibit
verb|draw attention to|emphasize;emphasise;highlight;stress;underline;accentuate|downplay;minimize
verb|make noticeable|reveal;expose;uncover;disclose;unveil|conceal;hide
verb|keep from being noticed|hide;conceal;obscure;mask;cover;disguise|reveal;expose
verb|give a name to|name;label;identify;designate;title;call
verb|give a detailed account|describe;depict;portray;characterize;characterise;represent
verb|bring an image to mind|imagine;envision;visualize;visualise;picture;conceive
verb|produce a new idea|invent;devise;design;create;innovate
verb|make a copy|copy;duplicate;reproduce;replicate;imitate|originate
verb|perform repeatedly|practice;practise;rehearse;drill;repeat;train
verb|teach a person|teach;educate;instruct;tutor;coach;train
verb|find information by investigation|research;study;investigate;explore;examine
verb|take part in something|participate;engage;contribute;join;take part|withdraw;abstain
verb|work together|collaborate;cooperate;coordinate;partner;team up|compete;oppose
verb|compete for success|compete;contend;vie;race;rival
verb|reach a desired result|succeed;achieve;accomplish;attain;prevail|fail
verb|not succeed|fail;falter;fall short;break down|succeed;prevail
adjective|certain to happen|certain;sure;definite;inevitable;assured|uncertain;doubtful
adjective|not definitely known|uncertain;unsure;doubtful;ambiguous;indeterminate|certain;definite
adjective|capable of occurring|possible;feasible;plausible;achievable;viable|impossible;infeasible
adjective|likely to occur|likely;probable;expected;plausible|unlikely;improbable
adjective|very common|common;ordinary;usual;typical;frequent;prevalent|rare;unusual
adjective|seldom found|rare;uncommon;scarce;infrequent;exceptional|common;frequent
adjective|different from others|unique;distinct;individual;singular;one-of-a-kind|ordinary;common
adjective|without changes|consistent;uniform;steady;constant;regular|inconsistent;variable
adjective|changing frequently|variable;inconsistent;fluctuating;unstable;erratic|constant;steady
adjective|having many parts|complex;complicated;intricate;sophisticated;elaborate|simple;straightforward
adjective|well suited to the purpose|appropriate;suitable;fitting;proper;apt;relevant|inappropriate;unsuitable
adjective|connected to the subject|relevant;related;pertinent;applicable;germane|irrelevant;unrelated
adjective|based on facts|factual;objective;accurate;verifiable;empirical|fictional;imaginary
adjective|based on imagination|fictional;imaginary;invented;fictitious;make-believe|factual;real
adjective|dependable in performance|reliable;dependable;trustworthy;consistent;faithful|unreliable;untrustworthy
adjective|able to bend or adapt|flexible;adaptable;versatile;pliable;resilient|rigid;inflexible
adjective|not easily changed|rigid;stiff;inflexible;fixed;strict|flexible;adaptable
adjective|very exact|precise;exact;accurate;specific;meticulous|vague;imprecise
adjective|not specific|vague;unclear;indefinite;ambiguous;imprecise|specific;explicit
adjective|complete in every detail|thorough;comprehensive;exhaustive;complete;meticulous|partial;superficial
adjective|brief and clear|concise;succinct;brief;compact;terse|wordy;verbose
adjective|using too many words|wordy;verbose;long-winded;prolix;rambling|concise;succinct
adjective|well arranged|organized;organised;orderly;structured;systematic;tidy|disorganized;chaotic
adjective|in a state of confusion|messy;chaotic;disorganized;untidy;cluttered|orderly;tidy
adjective|acting with care|careful;cautious;prudent;considerate;attentive|careless;reckless
adjective|acting without care|careless;negligent;reckless;heedless;thoughtless|careful;cautious
adjective|giving attention to others|thoughtful;considerate;attentive;kind;understanding|thoughtless;inconsiderate
adjective|showing good manners|polite;courteous;respectful;civil;well-mannered|rude;impolite
adjective|showing poor manners|rude;impolite;discourteous;disrespectful;uncivil|polite;courteous
adjective|able to wait calmly|patient;forbearing;tolerant;understanding|impatient;restless
adjective|unable to wait calmly|impatient;restless;irritable;anxious|patient;calm
adjective|not disturbed or worried|calm;composed;relaxed;tranquil;serene;peaceful|agitated;anxious
adjective|worried or uneasy|anxious;worried;nervous;uneasy;apprehensive;concerned|calm;relaxed
adjective|confident in one's abilities|confident;assured;self-assured;poised;certain|insecure;doubtful
adjective|eager to learn|curious;inquisitive;interested;investigative|indifferent;uninterested
adjective|showing eager interest|enthusiastic;excited;eager;keen;zealous|apathetic;indifferent
adjective|lacking interest|bored;uninterested;indifferent;apathetic;disengaged|engaged;enthusiastic
adjective|having much energy|energetic;active;lively;vigorous;dynamic|lethargic;tired
adjective|having little energy|tired;weary;exhausted;fatigued;drained|energetic;rested
adjective|focused on achieving a goal|determined;resolute;steadfast;persistent;dedicated|indecisive;wavering
adjective|able to recover after difficulty|resilient;adaptable;resourceful; hardy;robust|fragile;vulnerable
adjective|using new ways to solve problems|creative;inventive;imaginative;innovative;resourceful|unoriginal;conventional
adjective|showing truthfulness|honest;truthful;sincere;forthright;genuine|dishonest;deceitful
adjective|unbiased or just|fair;just;equitable;impartial;unbiased|unfair;biased
adjective|giving freely|generous;giving;charitable;bountiful;kind|stingy;selfish
adjective|concerned mainly with oneself|selfish;self-centred;self-serving;egocentric|generous;selfless
adjective|free from danger|safe;secure;protected;harmless|dangerous;unsafe
adjective|likely to cause harm|dangerous;hazardous;risky;unsafe;perilous|safe;harmless
adjective|costing much money|expensive;costly;pricey;high-priced|cheap;affordable
adjective|costing little money|cheap;inexpensive;affordable;economical;low-cost|expensive;costly
adjective|containing much wealth|rich;wealthy;affluent;prosperous|poor;impoverished
adjective|lacking money or resources|poor;impoverished;needy;destitute|rich;wealthy
adjective|available in great quantity|abundant;plentiful;ample;copious;bountiful|scarce;limited
adjective|limited in supply|scarce;limited;insufficient;meagre;sparse|abundant;plentiful
adjective|unusually excellent|amazing;astonishing;incredible;remarkable;extraordinary;wonderful|ordinary;dull
adjective|causing surprise|surprising;unexpected;astonishing;startling;unanticipated|expected;predictable
adjective|causing great pleasure|wonderful;marvellous;fantastic;excellent;superb;delightful|terrible;awful
adjective|highly unpleasant|terrible;horrible;awful;dreadful;appalling;atrocious|wonderful;excellent
adjective|uninteresting|boring;dull;tedious;monotonous;dreary|interesting;exciting
adjective|producing excitement|exciting;thrilling;exhilarating;stimulating;electrifying|boring;dull
adjective|causing amusement|funny;amusing;humorous;comical;hilarious;witty|serious;solemn
adjective|causing sympathy or emotion|moving;touching;poignant;heartfelt;stirring|unmoving
noun|a feeling or response|emotion;feeling;sentiment;reaction;affect
noun|great pleasure|joy;happiness;delight;pleasure;elation|sorrow;sadness
noun|deep sadness|sorrow;grief;sadness;anguish;despair|joy;happiness
noun|feeling of fear|fear;terror;dread;alarm;apprehension|courage;confidence
noun|anger caused by frustration|anger;rage;fury;irritation;resentment|calmness
noun|an expectation of improvement|hope;optimism;aspiration;expectation|despair; pessimism
noun|ability to face danger|courage;bravery;valour;fortitude;boldness|cowardice
noun|knowledge gained through observation|experience;practice;exposure;familiarity
noun|understanding of a subject|knowledge;understanding;awareness;expertise;comprehension|ignorance
noun|a learned ability|skill;ability;competence;proficiency;expertise;talent
noun|capacity to accomplish work|ability;capability;capacity;aptitude;potential
noun|a natural ability|talent;gift;aptitude;flair;knack
noun|a difficult situation|challenge;obstacle;hurdle;barrier;difficulty
noun|a positive result|success;achievement;accomplishment;triumph;victory|failure
noun|something that makes progress possible|advantage;benefit;asset;strength;merit|disadvantage;drawback
noun|an unfavorable feature|drawback;disadvantage;limitation;shortcoming;weakness|advantage;benefit
noun|a change for the better|improvement;progress;advance;enhancement;development|decline;deterioration
noun|the act of becoming worse|decline;deterioration;regression;degradation|improvement;progress
noun|a response to someone else's work|feedback;response;comment;evaluation;critique;assessment
noun|a view or belief|opinion;view;perspective;stance;position;belief
noun|a person's point of view|perspective;viewpoint;outlook;standpoint
noun|a set of instructions|instructions;directions;guidelines;steps;procedures
noun|a particular example|example;instance;illustration;sample;case
noun|a collection of information|data;information;records;details;statistics
noun|a brief account of main ideas|summary;overview;synopsis;outline;abstract
noun|a record of facts or events|report;account;record;document;statement
noun|a clear description of a term|definition;meaning;explanation;description
noun|words exchanged in conversation|conversation;discussion;dialogue;chat;exchange
noun|a formal talk|speech;address;lecture;presentation;oration
noun|a person who leads|leader;director;chief;guide;head;captain
noun|people who work together|team;group;crew;committee;unit;staff
noun|people living or working together|community;society;neighbourhood;neighborhood;group
noun|a place where students learn|school;academy;institution;learning centre
noun|a planned teaching session|lesson;class;session;instruction;tutorial
noun|a task completed for practice|assignment;exercise;task;activity;project
noun|a test of understanding|test;quiz;assessment;examination;evaluation
noun|a solution to a question|answer;solution;response;explanation
noun|a mistake|error;mistake;fault;inaccuracy;blunder|accuracy;correctness
noun|an expected way of behaving|rule;regulation;guideline;standard;requirement
noun|accepted qualities or expectations|standard;criterion;benchmark;measure;expectation
noun|something needed to meet a goal|requirement;necessity;condition;prerequisite
noun|a choice available|option;alternative;possibility;choice
noun|a special quality|feature;characteristic;attribute;trait;property
noun|an area or kind of subject|topic;subject;theme;issue;matter
noun|a main or central idea|theme;message;motif;central idea
noun|a person's actions|behaviour;behavior;conduct;actions;demeanour;demeanor
noun|regular repeated action|habit;routine;custom;practice;pattern
noun|an occurrence or activity|event;occasion;incident;happening; occurrence
noun|conditions surrounding something|environment;surroundings;setting;context;conditions
noun|a place or position|location;place;site;position;spot
noun|a particular amount of time|period;interval;duration;span;term
noun|a very short time|moment;instant;second;flash
noun|the beginning of something|beginning;start;origin;onset;commencement|end;conclusion
noun|the last part of something|end;ending;conclusion;finish;finale|beginning;start
noun|a path taken to a place|route;path;course;way;trail
noun|movement from place to place|journey;trip;voyage;expedition;excursion
noun|a wide area of land|landscape;terrain;countryside;scenery
noun|land next to water|shore;coast;beach;waterfront;bank
noun|an area of trees|forest;woodland;woods;grove
noun|water falling from the sky|rain;rainfall;precipitation;shower
noun|a sudden strong wind|gust;blast;flurry;squall
noun|something in the natural world|nature;environment;ecosystem;wilderness
noun|a living being|organism;creature;living thing;life form
noun|the surroundings of a living thing|habitat;environment;ecosystem;home
noun|a source of energy or material|resource;material;supply;asset
noun|a substance used to make something|material;substance;matter;ingredient
noun|a test under controlled conditions|experiment;trial;investigation;test
noun|an explanation tested by evidence|theory;model;framework;explanation
noun|a testable proposed explanation|hypothesis;prediction;proposition
noun|a representation of something|model;representation;diagram;prototype
noun|one part of a whole|part;portion;section;component;element;piece
noun|a smaller piece of something|fragment;piece;portion;segment;shard
noun|the complete quantity|whole;total;entirety;aggregate|part;fraction
noun|a quantity or size|amount;quantity;volume;measure;sum
noun|a number describing a share|fraction;proportion;ratio;share
noun|the answer after addition|sum;total;aggregate
noun|numerical difference or distinction|difference;variation;distinction;disparity|similarity
noun|a common feature|similarity;resemblance;likeness;parallel|difference
adverb|in a careful way|carefully;cautiously;prudently;attentively|carelessly
adverb|in a fast way|quickly;rapidly;swiftly;speedily;promptly|slowly
adverb|without delay|immediately;instantly;promptly;at once|eventually;later
adverb|at a later time|eventually;ultimately;finally;in time|immediately
adverb|on a regular basis|regularly;frequently;often;repeatedly|rarely;seldom
adverb|not very often|rarely;seldom;infrequently;occasionally|often;frequently
adverb|in the same manner|similarly;likewise;equally;comparably
adverb|in a different manner|differently;otherwise;alternatively
adverb|with certainty|certainly;definitely;undoubtedly;surely|possibly
adverb|with some uncertainty|perhaps;maybe;possibly;conceivably|certainly
adverb|as a result|therefore;thus;consequently;accordingly;hence
adverb|regardless of what precedes|however;nevertheless;nonetheless;still;yet
adverb|in the first place|first;initially;originally;at first
adverb|after a preceding action|then;next;subsequently;afterward;later
adverb|without another person|alone;independently;separately;by oneself|together
adverb|with others|together;jointly;collectively;cooperatively|alone;separately
adjective|not wanted or gladly accepted|unwelcome;unwanted;undesirable;uninvited;unpleasant;objectionable|welcome;desired
verb|express appreciation|thank;acknowledge;appreciate;express gratitude;recognize|criticize;blame
adjective|feeling appreciation|grateful;thankful;appreciative;obliged|ungrateful;resentful
noun|feeling of appreciation|gratitude;thankfulness;appreciation;recognition|ingratitude
verb|make someone comfortable|reassure;comfort;console;soothe;encourage;put at ease|alarm;upset
adjective|pleasant and open towards guests|hospitable;welcoming;friendly;warm;gracious;inviting|hostile;unfriendly
verb|ask someone to attend or join|invite;welcome;ask;request;include|exclude;dismiss
noun|an invitation to something|invitation;request;summons;offer
verb|forgive or excuse a fault|forgive;pardon;excuse;absolve;overlook|blame;condemn
verb|express regret for a fault|apologize;say sorry;express regret;make amends
adjective|showing regret|sorry;regretful;remorseful;apologetic;contrite|unrepentant
verb|make a remark about something|comment;remark;observe;mention;note;state
verb|convey information|communicate;convey;transmit;share;relay;express|conceal;withhold
noun|an exchange of ideas|conversation;discussion;dialogue;chat;exchange;talk
verb|talk about a subject|discuss;debate;consider;examine;review;talk over
verb|reach a conclusion together|agree;consent;concur;assent;approve|disagree;object
verb|hold a different opinion|disagree;differ;object;dissent;contest|agree;concur
verb|arrange in a useful order|organize;organise;arrange;sort;classify;structure;order|disorganize;scatter
verb|check the accuracy of work|verify;confirm;validate;check;authenticate;corroborate|disprove;invalidate
verb|find a mistake and correct it|proofread;edit;revise;correct;check;review
noun|a mistake or inaccuracy|error;mistake;fault;flaw;oversight;inaccuracy|accuracy;correctness
adjective|able to be depended on|reliable;dependable;trustworthy;consistent;steadfast|unreliable;undependable
adjective|not changing greatly|consistent;steady;stable;uniform;regular|inconsistent;variable
adjective|able to change according to circumstances|flexible;adaptable;versatile;adjustable|rigid;inflexible
verb|make a plan for something|plan;prepare;arrange;design;schedule;organize
noun|a planned arrangement|schedule;timetable;agenda;programme;itinerary
verb|give someone knowledge or skills|teach;instruct;educate;train;coach;tutor|mislead
noun|the process of acquiring knowledge|learning;education;study;training;instruction
verb|display skill through repetition|practise;practice;rehearse;train;exercise;drill
adjective|having or showing skill|skilled;capable;competent;proficient;adept;accomplished|unskilled;inept
verb|make something simpler|simplify;streamline;clarify;reduce;condense|complicate
verb|add greater detail|elaborate;expand;develop;explain;amplify|abbreviate;condense
verb|give a brief explanation of main ideas|summarize;summarise;outline;recap;condense;digest|elaborate
verb|look closely at similarities and differences|compare;contrast;evaluate;examine;weigh
verb|find how much something is worth|assess;evaluate;appraise;estimate;judge;rate
noun|response about someone's work|feedback;comments;response;critique;assessment;evaluation
adjective|helpful and intended to improve|constructive;helpful;productive;useful;supportive|destructive;unhelpful
noun|ability to do something well|skill;ability;competence;proficiency;expertise;talent
noun|work given to someone|assignment;task;exercise;project;activity;duty
noun|a chance to do something|opportunity;chance;opening;possibility;prospect
verb|help someone gain confidence|encourage;motivate;inspire;support;reassure|discourage;deter
verb|direct attention to something|focus;concentrate;attend;centre;center|distract
adjective|suitable for a particular situation|appropriate;suitable;fitting;proper;apt|inappropriate;unsuitable
adjective|clearly related to a topic|relevant;pertinent;applicable;related|irrelevant;unrelated
adjective|very detailed and careful|thorough;comprehensive;meticulous;exhaustive;detailed|superficial;incomplete
adjective|easy to obtain or use|accessible;available;obtainable;reachable|inaccessible;unavailable
verb|change something to suit a need|adapt;adjust;modify;customize;customise;tailor
verb|select what is most important|prioritize;prioritise;rank;order;emphasize;emphasise
verb|put particular emphasis on|emphasize;emphasise;highlight;stress;underline;accentuate|downplay;minimize
adjective|having no difficulty in understanding|understandable;clear;comprehensible;intelligible;plain|confusing;incomprehensible
adjective|using few words effectively|concise;brief;succinct;compact;terse|wordy;verbose
adjective|using too many words|verbose;wordy;long-winded;prolix;repetitive|concise;succinct
verb|make something less severe|reduce;lessen;diminish;decrease;mitigate;alleviate|increase;intensify
verb|express something in different words|paraphrase;rephrase;reword;restate;rewrite
noun|exact meaning of a word|definition;meaning;sense;interpretation;explanation
noun|word with a similar meaning|synonym;alternative;equivalent;near-synonym|antonym
noun|word with an opposite meaning|antonym;opposite;contrary|synonym
adjective|not the same|different;distinct;dissimilar;unlike;divergent|same;similar
adjective|feeling uneasy about something|anxious;worried;apprehensive;uneasy;nervous;concerned|calm;relaxed
adjective|feeling no uncertainty or agitation|calm;composed;collected;tranquil;serene;unruffled|agitated;anxious
adjective|unable to remain calm|agitated;disturbed;flustered;unsettled;restless|composed;calm
adjective|feeling intense surprise|astonished;amazed;astounded;stunned;startled;flabbergasted|unsurprised
adjective|feeling disappointed by obstacles|frustrated;exasperated;discouraged;disheartened;annoyed|satisfied;encouraged
adjective|feeling ashamed in front of others|embarrassed;self-conscious;abashed;mortified;chagrined|unashamed;confident
adjective|feeling sure of oneself|confident;self-assured;assured;poised;secure|insecure;hesitant
adjective|not certain of a decision|uncertain;unsure;doubtful;hesitant;undecided;tentative|certain;decisive
adjective|feeling satisfaction with an achievement|proud;pleased;gratified;fulfilled;triumphant|ashamed;disappointed
adjective|showing consideration for others|considerate;thoughtful;attentive;solicitous;tactful|inconsiderate;thoughtless
adjective|showing willingness to understand another person|empathetic;understanding;compassionate;sympathetic;caring|callous;unsympathetic
adjective|sharing freely with others|generous;charitable;giving;openhanded;munificent|stingy;selfish
adjective|showing awareness of others' feelings|sensitive;perceptive;responsive;receptive;attuned|insensitive;oblivious
adjective|showing no concern for others|indifferent;apathetic;unconcerned;detached;disinterested|concerned;engaged
adjective|wanting to learn more|curious;inquisitive;interested;questioning;inquiring|indifferent;uninterested
adjective|working with effort and care|diligent;industrious;hardworking;assiduous;conscientious|idle;negligent
adjective|able to wait without becoming upset|patient;forbearing;tolerant;uncomplaining;even-tempered|impatient
adjective|not easily discouraged|persistent;determined;tenacious;resolute;steadfast|wavering;quit
adjective|ready to undertake a challenge|eager;enthusiastic;keen;avid;ardent;anxious|reluctant;apathetic
adjective|not wanting to act|reluctant;unwilling;disinclined;hesitant;averse|willing;eager
adjective|acting without considering consequences|reckless;careless;heedless;rash;imprudent;hasty|cautious;prudent
adjective|taking care to avoid risk|cautious;careful;prudent;wary;circumspect|reckless;rash
adjective|able to act without fear|fearless;brave;bold;undaunted;intrepid;valiant|fearful;timid
adjective|lacking confidence in social situations|shy;timid;reserved;bashful;retiring|outgoing;assertive
adjective|comfortable interacting with people|outgoing;sociable;gregarious;extroverted;affable|withdrawn;reserved
adjective|speaking in a direct and honest way|candid;frank;forthright;outspoken;straightforward|evasive;guarded
adjective|showing a false sense of importance|arrogant;conceited;haughty;supercilious;pretentious|humble;modest
adjective|not boasting of one's importance|humble;modest;unassuming;unpretentious;meek|arrogant;boastful
adjective|not influenced by personal preference|impartial;unbiased;objective;neutral;evenhanded|biased;partial
adjective|worthy of respect|admirable;praiseworthy;commendable;honourable;exemplary|disgraceful;reprehensible
adjective|not behaving in accordance with rules|dishonest;deceitful;untruthful;duplicitous;fraudulent|honest;truthful
adjective|sharing a dependable bond|loyal;faithful;devoted;true;constant|disloyal;faithless
adjective|physically exhausted|tired;weary;fatigued;worn-out;drained;spent|rested;energetic
adjective|full of activity and energy|energetic;lively;vigorous;dynamic;animated;sprightly|lethargic;listless
adjective|looking or feeling physically weak|feeble;frail;weak;debilitated;enervated|strong;robust
adjective|in good physical condition|healthy;fit;well;hale;robust;sound|unhealthy;ill
adjective|causing discomfort or distress|painful;agonizing;distressing;excruciating;sore|painless;comfortable
adjective|easy to carry or move|portable;mobile;transportable;lightweight;movable|fixed;immovable
adjective|not weighing much|light;lightweight;airy;featherweight|heavy;weighty
adjective|weighing a great deal|heavy;weighty;hefty;ponderous;massive|light;weightless
adjective|having a rough texture|rough;coarse;gritty;abrasive;uneven|smooth;polished
adjective|free from roughness|smooth;sleek;even;polished;silky|rough;coarse
adjective|not solid or rigid|soft;pliable;cushioned;supple;yielding|hard;rigid
adjective|able to withstand force|durable;sturdy;tough;resilient;hard-wearing|fragile;delicate
adjective|easily broken or damaged|fragile;delicate;brittle;breakable;frail|durable;sturdy
adjective|having great width|wide;broad;expansive;sweeping;spacious|narrow;restricted
adjective|having little width|narrow;slim;thin;restricted;constricted|wide;broad
adjective|having a great vertical measurement|tall;high;lofty;towering;soaring|short;low
adjective|inclining sharply|steep;precipitous;sheer;abrupt|gentle;gradual
adjective|not far away|near;nearby;close;adjacent;neighbouring;proximate|far;distant
adjective|far away in space or time|distant;remote;faraway;removed;outlying|near;immediate
adjective|happening now|current;present;contemporary;ongoing;existing|past;former
adjective|happening at regular intervals|periodic;regular;recurring;recurrent;cyclical|irregular;sporadic
adjective|occurring at unpredictable intervals|sporadic;occasional;intermittent;erratic;irregular|regular;constant
adjective|lasting a short time|temporary;brief;fleeting;transient;short-lived;momentary|permanent;lasting
adjective|continuing indefinitely|permanent;enduring;lasting;perpetual;long-term|temporary;transient
adjective|existing at the same time|simultaneous;concurrent;contemporaneous;synchronous|successive;separate
adjective|happening one after another|successive;consecutive;sequential;serial|simultaneous
adjective|before the expected time|early;premature;advance;untimely|late;delayed
adjective|after the expected time|late;belated;delayed;tardy;overdue|early;punctual
adjective|existing in a large amount|abundant;plentiful;copious;ample;profuse|scarce;meagre
adjective|existing in a small amount|scarce;scant;meagre;sparse;limited;insufficient|abundant;plentiful
adjective|having no unused space|full;filled;packed;crowded;brimming|empty;vacant
adjective|containing nothing|empty;vacant;bare;unoccupied;void|full;occupied
adjective|present in a wide range of varieties|diverse;varied;assorted;heterogeneous;manifold|uniform;homogeneous
adjective|resembling the usual kind|typical;ordinary;commonplace;characteristic;representative|atypical;exceptional
adjective|beyond what is ordinary|exceptional;extraordinary;remarkable;singular;uncommon|ordinary;typical
adjective|unfamiliar or unexpected|peculiar;odd;unusual;eccentric;atypical;quirky|normal;conventional
adjective|existing according to established custom|traditional;conventional;customary;orthodox;established|unconventional;novel
adjective|using new ideas and methods|innovative;inventive;creative;original;groundbreaking;ingenious|conventional;derivative
adjective|having a practical purpose|functional;practical;usable;utilitarian;serviceable|impractical;ornamental
adjective|achieving the intended result|effective;successful;efficacious;productive;potent|ineffective;unsuccessful
adjective|using resources well|efficient;economical;streamlined;resourceful;cost-effective|wasteful;inefficient
adjective|difficult to identify or understand|ambiguous;unclear;equivocal;vague;obscure|clear;unambiguous
adjective|having a specific unambiguous meaning|explicit;definite;precise;unequivocal;unambiguous|implicit;vague
adjective|suggested without being stated directly|implicit;implied;tacit;unstated;inferred|explicit;stated
adjective|supported by sound reasoning|logical;rational;coherent;reasoned;sensible|illogical;irrational
adjective|not supported by sound reasoning|irrational;illogical;unreasonable;absurd;incoherent|rational;logical
adjective|likely to happen|probable;likely;plausible;expected;anticipated|improbable;unlikely
adjective|able to happen or be achieved|possible;feasible;attainable;achievable;viable|impossible;infeasible
adjective|certain to occur|inevitable;unavoidable;inescapable;bound;unpreventable|avoidable;preventable
adjective|worthy of belief|credible;believable;convincing;plausible;trustworthy|incredible;implausible
adjective|not based on facts|false;untrue;incorrect;erroneous;inaccurate;spurious|true;accurate
adjective|containing the right information|accurate;correct;exact;precise;faithful|inaccurate;incorrect
adjective|not suitable for all cases|approximate;estimated;rough;inexact;near|exact;precise
adjective|complete in every necessary part|complete;whole;entire;intact;comprehensive|partial;incomplete
adjective|not completed or not containing the whole|incomplete;unfinished;partial;fragmentary;deficient|complete;finished
adjective|presenting a balanced total|overall;general;total;aggregate;collective|individual;particular
adjective|relating to one distinct item|individual;particular;separate;distinct;discrete|collective;general
adjective|belonging to a smaller group|specialized;specialised;specific;technical;particular|general;broad
adjective|not shared with everyone|private;personal;confidential;restricted;exclusive|public;open
adjective|accessible by everyone|public;open;communal;shared;unrestricted|private;confidential
adjective|having official authorization|official;authorized;approved;sanctioned;certified|unofficial;unauthorized
adjective|required by rules or circumstances|mandatory;compulsory;obligatory;required;imperative|optional;voluntary
adjective|chosen rather than required|optional;voluntary;elective;discretionary|mandatory;compulsory
verb|take part in an activity|participate;engage;join;contribute;get involved|withdraw;abstain
verb|continue to exist or progress|continue;proceed;persist;carry on;endure;remain|cease;stop
verb|bring an activity to an end|stop;cease;halt;terminate;discontinue;suspend|continue;resume
verb|begin something again|resume;restart;recommence;renew;pick up|stop;suspend
verb|put something off to a later time|delay;postpone;defer;put off;reschedule|expedite;advance
verb|make an action happen sooner|accelerate;expedite;hasten;speed up;quicken|delay;slow
verb|make a process slower|slow;decelerate;retard;impede;hinder|accelerate;expedite
verb|prevent something from occurring|prevent;avert;preclude;forestall;avoid;ward off|cause;permit
verb|keep someone safe from harm|protect;safeguard;defend;shield;preserve;secure|endanger;expose
verb|put someone at risk|endanger;jeopardize;threaten;imperil;compromise|protect;safeguard
verb|make something less dangerous|mitigate;alleviate;moderate;ease;reduce;minimize|aggravate;intensify
verb|make a problem more severe|aggravate;exacerbate;worsen;intensify;heighten|alleviate;mitigate
verb|bring something into existence|generate;create;originate;produce;initiate;form|destroy;eliminate
verb|cause something to disappear|remove;eliminate;erase;delete;discard;abolish|retain;preserve
verb|keep something in existence|preserve;retain;maintain;conserve;keep;sustain|discard;destroy
verb|bring something back to an earlier state|restore;reinstate;recover;reestablish;revive|damage;disrupt
verb|make something new again|renew;refresh;revitalize;rejuvenate;renovate|degrade;exhaust
verb|fix something broken|repair;mend;restore;rectify;fix;patch|damage;break
verb|bring separate things together|combine;merge;unite;integrate;consolidate;blend|separate;divide
verb|take things apart|separate;divide;split;detach;disassemble;segregate|combine;unite
verb|give details in a logical order|describe;depict;portray;characterize;delineate;detail
verb|provide a reason for an action|justify;defend;explain;vindicate;rationalize
verb|show why an idea is correct|prove;demonstrate;establish;substantiate;confirm|disprove;refute
verb|show why an idea is wrong|refute;rebut;disprove;contradict;invalidate|prove;confirm
verb|accept that something is true|acknowledge;admit;concede;recognize;accept|deny;reject
verb|say something is not true|deny;disclaim;repudiate;refute;disavow|admit;acknowledge
verb|make a prediction about the future|predict;forecast;anticipate;project;foresee;prognosticate
verb|make a guess without certainty|speculate;conjecture;surmise;guess;hypothesize
verb|regard something as likely|assume;suppose;presume;expect;believe
verb|come to a conclusion from evidence|infer;deduce;derive;reason;conclude
verb|look for something systematically|investigate;research;examine;explore;probe;inquire
verb|pay attention to something|notice;observe;detect;perceive;discern;spot|overlook;ignore
verb|not pay attention to something|ignore;disregard;overlook;neglect;dismiss|notice;consider
verb|think deeply about something|ponder;reflect;contemplate;deliberate;meditate;consider
verb|remember information or an event|recall;remember;recollect;reminisce;retrieve|forget
verb|lose the memory of something|forget;overlook;fail to remember|recall;remember
verb|make an effort to do something|attempt;try;endeavour;strive;seek;undertake
verb|reach a desired goal|achieve;accomplish;attain;fulfill;realize;succeed|fail;miss
verb|not reach an intended goal|fail;fall short;falter;underperform|succeed;achieve
verb|work together towards a goal|collaborate;cooperate;coordinate;partner;team up|compete;oppose
verb|try to do better than someone else|compete;vie;contend;rival;contest
verb|go beyond a limit or expectation|exceed;surpass;outstrip;outdo;transcend|fall short;underperform
verb|make something easier for someone|facilitate;assist;enable;ease;simplify;smooth
verb|make an activity more difficult|hinder;hamper;obstruct;impede;inhibit;interfere|facilitate;assist
verb|persuade a person to do something|persuade;convince;induce;influence;prevail upon;urge|dissuade;discourage
verb|persuade a person not to act|dissuade;discourage;deter;divert;talk out of|persuade;encourage
verb|speak forcefully in support of something|advocate;champion;promote;endorse;support|oppose;condemn
verb|actively resist an idea or action|oppose;resist;protest;challenge;contest;counter|support;advocate
verb|make a reasonable compromise|negotiate;bargain;mediate;settle;reconcile
verb|make a selection from alternatives|choose;select;opt for;decide on;pick;prefer
verb|choose to take no action|abstain;refrain;forgo;desist;withhold
verb|stop possessing or controlling something|relinquish;surrender;cede;yield;give up|retain;keep
verb|take possession of something|acquire;obtain;procure;secure;gain;collect|lose;relinquish
verb|make something available to others|provide;supply;furnish;deliver;offer;dispense
verb|divide things among several recipients|distribute;allocate;apportion;assign;dispense;share
verb|give a role or responsibility|appoint;designate;assign;nominate;commission
verb|put something in a specific place|position;place;locate;set;station;deposit
verb|change the position of something|move;shift;relocate;transfer;reposition;displace
verb|come into sight|appear;emerge;surface;materialize;arise|disappear;vanish
verb|cease to be visible|disappear;vanish;fade;evaporate;recede|appear;emerge
verb|go away from a location|leave;depart;exit;withdraw;retreat|arrive;enter
verb|come to a destination|arrive;reach;come;appear;get to|depart;leave
verb|move quickly away from danger|escape;flee;evade;elude;get away
verb|move towards a destination|approach;advance;draw near;come closer|retreat;withdraw
verb|move slowly without a fixed purpose|wander;roam;ramble;meander;drift;amble
verb|move quickly in many directions|scatter;disperse;spread;strew;fan out|gather;collect
verb|come together at one place|assemble;gather;congregate;convene;collect|disperse;scatter
verb|open something that is closed|open;unseal;unlock;unfasten;uncover|close;seal
verb|close an opening tightly|seal;close;shut;secure;fasten|open;unseal
verb|make a substance become liquid|melt;liquefy;thaw;dissolve|freeze;solidify
verb|make a substance become solid|solidify;harden;set;congeal;freeze|liquefy;melt
verb|become greater in size or amount|expand;grow;increase;enlarge;extend;escalate|contract;shrink
verb|become smaller in size or amount|shrink;contract;diminish;decrease;wane;recede|expand;grow
verb|make a sound clearer or louder|amplify;enhance;intensify;strengthen;boost|dampen;muffle
verb|make a sound less audible|muffle;dampen;mute;soften;deaden|amplify;increase
verb|produce a sudden loud noise|bang;crash;slam;clatter;boom;thunder
verb|speak in a very quiet voice|whisper;murmur;mutter;hush;undertone
verb|speak loudly or forcefully|shout;yell;cry;holler;exclaim;bellow|whisper;murmur
verb|speak unclearly or indistinctly|mumble;mutter;slur;stammer;babble
verb|make a light or object appear bright|illuminate;light;brighten;enlighten;light up|darken;dim
verb|become darker or less bright|dim;darken;fade;obscure;shade|brighten;illuminate
noun|reason that produces an effect|cause;source;origin;factor;impetus;trigger|effect;consequence
noun|what happens as a result of something|effect;outcome;consequence;result;impact;repercussion
noun|a situation that requires a choice|dilemma;predicament;quandary;problem;conundrum
noun|an approach to solving a problem|solution;remedy;resolution;answer;workaround;fix
noun|something that prevents progress|obstacle;barrier;hindrance;impediment;roadblock;setback
noun|a sign pointing to a conclusion|evidence;proof;indication;testimony;substantiation;corroboration
noun|something that may explain an event|hypothesis;theory;conjecture;proposition;assumption
noun|a view held about a subject|opinion;view;perspective;judgment;position;stance
noun|a way of considering a situation|perspective;viewpoint;outlook;angle;standpoint;frame of reference
noun|an aim of an action|goal;objective;target;aim;purpose;ambition
noun|a design for accomplishing an aim|strategy;plan;approach;method;tactic;scheme
noun|an established method of action|procedure;process;protocol;routine;method;practice
noun|a set of guidelines or principles|framework;structure;system;model;scheme
noun|a customary way of doing things|custom;tradition;habit;practice;convention;ritual
noun|a recurring arrangement|pattern;sequence;design;configuration;arrangement
noun|a noticeable difference|contrast;distinction;difference;disparity;divergence
noun|a point of resemblance|similarity;likeness;resemblance;parallel;affinity
noun|a relationship between things|connection;association;link;relation;correlation;bond
noun|a group of connected parts|network;system;mesh;web;interconnection
noun|a thing that represents an idea|symbol;sign;token;emblem;representation;icon
noun|a recognizable characteristic|feature;attribute;trait;quality;property;aspect
noun|a specific kind of object|category;class;type;kind;variety;group
noun|an illustrative instance|example;instance;illustration;case;sample;specimen
noun|a small portion of a whole|fragment;piece;part;segment;portion;section
noun|a complete collection of items|collection;set;assemblage;compilation;assortment
noun|a sequence of linked actions or events|chain;series;sequence;progression;succession
noun|a sudden unexpected event|surprise;shock;jolt;astonishment;revelation
noun|a difficult period of uncertainty|crisis;emergency;upheaval;turmoil;predicament
noun|a period of great achievement|success;triumph;victory;accomplishment;achievement
noun|a failure to achieve an aim|failure;defeat;setback;disappointment;collapse
noun|a feeling of great excitement|enthusiasm;zeal;ardour;eagerness;exuberance
noun|a feeling of serious concern|anxiety;worry;apprehension;unease;distress;trepidation
noun|a feeling of deep sadness|grief;sorrow;anguish;heartache;lamentation
noun|a feeling of great happiness|joy;delight;elation;bliss;exhilaration
noun|a feeling of irritation or resentment|anger;rage;wrath;indignation;resentment
noun|a strong desire to accomplish something|ambition;aspiration;drive;determination;motivation
noun|the willingness to persevere|perseverance;persistence;tenacity;resolve;grit
noun|an ability to overcome hardship|resilience;fortitude;endurance;strength;adaptability
noun|a natural ability to do something|talent;aptitude;gift;knack;flair
noun|a person's reputation for honesty|integrity;honesty;rectitude;probity;uprightness
noun|an act of generosity|kindness;generosity;benevolence;goodwill;charity
noun|a feeling of connection with another|friendship;companionship;fellowship;camaraderie;rapport
noun|an arrangement between parties|agreement;accord;contract;arrangement;pact;understanding
noun|a serious disagreement|dispute;conflict;controversy;argument;contention
noun|an expression of praise|compliment;praise;commendation;acclaim;tribute
noun|a statement expressing dissatisfaction|complaint;grievance;objection;protest;criticism
noun|a public statement of information|announcement;notice;declaration;bulletin;proclamation
noun|a spoken or written report|account;report;record;narrative;chronicle
noun|a short piece of writing|note;memorandum;memo;message;jotting
noun|a written explanation about a subject|essay;composition;article;paper;treatise
noun|a list of sources or works|bibliography;references;source list;works cited
noun|a short restatement of a text|summary;abstract;synopsis;digest;outline;recapitulation
noun|a prepared version awaiting revision|draft;outline;manuscript;version;preliminary text
noun|a change made to improve a text|revision;amendment;alteration;modification;correction
noun|a planned set of learning activities|curriculum;syllabus;course;program;programme
noun|an examination of knowledge|test;quiz;exam;assessment;evaluation
noun|a gathering to discuss matters|meeting;conference;session;assembly;consultation
noun|a gathering for a special occasion|event;occasion;function;celebration;ceremony
noun|an activity undertaken for enjoyment|recreation;leisure;pastime;hobby;diversion
noun|a large natural body of water|lake;mere;loch;inland sea
noun|a flowing body of water|river;stream;watercourse;brook;creek
noun|an area covered with trees|forest;woodland;woods;grove;thicket
noun|an open area of grass|meadow;pasture;grassland;field;prairie
noun|an area of land of great height|mountain;peak;summit;highland;ridge
noun|a low area of land|valley;dale;glen;basin;depression
noun|an enclosed built structure for living|dwelling;residence;habitation;home;abode
noun|a large built structure|building;edifice;structure;construction
noun|a place used for business|office;workplace;premises;establishment
noun|a means of getting from place to place|transport;transportation;conveyance;transit
noun|the act of moving from one place to another|journey;trip;travel;voyage;excursion
noun|a person moving to a destination|traveller;traveler;passenger;voyager;commuter
noun|a path used for travel|route;path;course;way;itinerary
noun|a location to which someone travels|destination;endpoint;goal;terminus
adverb|by chance rather than intention|accidentally;inadvertently;unintentionally;by chance|deliberately;intentionally
adverb|with a specific intention|deliberately;intentionally;purposefully;knowingly|accidentally;unintentionally
adverb|without delay|immediately;instantly;promptly;at once;forthwith|eventually;later
adverb|after some time has passed|eventually;ultimately;finally;in time;in the end
adverb|in a gradual manner|gradually;progressively;steadily;incrementally;little by little|suddenly;abruptly
adverb|with little warning|suddenly;abruptly;unexpectedly;all of a sudden;without warning|gradually
adverb|in a frequent manner|frequently;often;regularly;repeatedly;habitually|rarely;seldom
adverb|not frequently|rarely;seldom;infrequently;hardly ever;occasionally|frequently;often
adverb|at all times|always;constantly;continually;invariably;perpetually|never
adverb|at no time|never;not ever;at no time|always;ever
adverb|judging by how things appear|apparently;seemingly;ostensibly;on the face of it
adverb|in a manner that is obvious|clearly;plainly;obviously;evidently;manifestly
adverb|in addition to what was said|furthermore;moreover;additionally;besides;also
adverb|despite a preceding fact|nevertheless;nonetheless;still;however;even so
adverb|as a consequence of what was said|therefore;thus;consequently;hence;accordingly;as a result
adverb|in the same manner|similarly;likewise;correspondingly;equally
adverb|as an alternative|alternatively;instead;otherwise;on the other hand
adverb|to the greatest degree|entirely;completely;totally;wholly;utterly;fully|partially;incompletely
adverb|to a limited extent|partially;partly;somewhat;to some extent;moderately|entirely;completely
adverb|in a manner showing particular attention|carefully;attentively;meticulously;diligently;thoughtfully|carelessly;hastily
adverb|in a direct manner|directly;straight;explicitly;forthrightly;without delay|indirectly
adverb|in a precise manner|precisely;exactly;accurately;specifically|approximately;roughly
adverb|in a way that is not exact|approximately;roughly;about;around;more or less|exactly;precisely
`.trim().split('\n').map(line=>{let [pos,meaning,terms,opposites='']=line.split('|');return {pos,meaning,terms:terms.split(';').map(w=>w.trim()),opposites:opposites.split(';').map(w=>w.trim()).filter(Boolean)}})
