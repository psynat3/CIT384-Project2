$(function() { // Makes sure that your function is called once all the DOM elements of the page are ready to be used.

  // Build the pet picker buttons at the top (one button for each pet in the pets array)
  buildPetPicker();

  // Called function to update the name, happiness, weight, and energy of our pet in our HTML
  checkAndUpdatePetInfoInHtml();

  // When each button is clicked, it will "call" function for that button (functions are below)
  $('.treat-button').click(clickedTreatButton);
  $('.play-button').click(clickedPlayButton);
  $('.exercise-button').click(clickedExerciseButton);
  $('.nap-button').click(clickedNapButton); // new button

  /*
   * UNIQUE METHOD #1: .trigger()
   * ---------------------------------------------------------------
   * .trigger(eventType) makes jQuery run every handler that is attached
   * to that event on the selected element, just like a real user did it.
   * So $('.treat-button').trigger('click') acts the same as someone
   * actually clicking the Treat button with the mouse.
   *
   * I use it here to add keyboard shortcuts. When you press T, P, E, or N
   * on the keyboard, I find the matching button and call .trigger('click')
   * on it. This way I don't have to copy the button logic into the key
   * handler. The click handler runs, "this" is still the button, and the
   * button highlight, sound, and speech bubble all happen the same way.
   */
  $(document).keydown(function(event) {
    // Don't run shortcuts if the user is holding the key down (it would spam)
    if (event.originalEvent && event.originalEvent.repeat) {
      return;
    }

    var key = String.fromCharCode(event.which).toUpperCase();

    // Each button has a data-key attribute in the HTML (T, P, E, N)
    var matchingButton = $('.button-container button[data-key="' + key + '"]');

    if (matchingButton.length > 0) {
      matchingButton.trigger('click'); // pretend the user clicked it
    }
  });
});

// Add a variable "pet_info" equal to a object with the name (string), weight (number), and happiness (number) of your pet
// I also added energy (for the new Nap button) and image (so each pet can have its own picture)
var pet_info = {
  name: "Mochi",
  weight: 22,
  happiness: 10,
  energy: 60,
  image: "images/mochi.svg"
};

// Object constructor so I can make more pets (extra credit idea from the project sheet)
function Pet(name, weight, happiness, energy, image) {
  this.name = name;
  this.weight = weight;
  this.happiness = happiness;
  this.energy = energy;
  this.image = image;
}

// List of all the pets. pet_info is the first one, the other two are made with the constructor.
// When you switch pets, pet_info just points to a different object in this array.
var pets = [
  pet_info,
  new Pet("Pepper", 30, 6, 85, "images/pepper.svg"),
  new Pet("Nugget", 12, 14, 35, "images/nugget.svg")
];

// How much energy play and exercise use up
var PLAY_ENERGY_COST = 15;
var EXERCISE_ENERGY_COST = 25;
var MAX_ENERGY = 100;

// Things the pet can say after each button press. One gets picked at random each time.
var petComments = {
  treat: [
    "Yum! Best. Treat. Ever.",
    "Nom nom nom... got any more?",
    "You're my favorite human!",
    "I'd do a trick for another one of those."
  ],
  play: [
    "Throw the ball again! Again!",
    "Zoomies time!!",
    "Playing with you is the best part of my day.",
    "Tag, you're it!"
  ],
  exercise: [
    "Ugh... do we have to run another lap?",
    "My paws are tired but I feel strong.",
    "Fine, I'll jog. But I want a treat after.",
    "Huff... puff... is it over yet?"
  ],
  nap: [
    "Zzz... dreaming about squirrels...",
    "Ahh, that nap was exactly what I needed.",
    "Five more minutes... okay I'm up!",
    "Recharged and ready to go!"
  ],
  tooTired: [
    "I'm way too tired for that. Can I take a nap first?",
    "*yawns* My legs won't move. Nap please?",
    "Not right now, I'm out of energy..."
  ],
  sad: [
    "I'm really sad right now... a treat or some playtime would help.",
    "*whimpers* Nobody wants to play with me..."
  ],
  fullyRested: [
    "I'm not even tired! Let's do something fun!",
    "Nap? I'm already at full energy!"
  ]
};

// Timer used to clear the button highlight after a moment
var highlightTimer;

// Audio context for the sound effects (made the first time a sound plays)
var audioContext = null;


function clickedTreatButton() {
  highlightButton($(this));

  // Increase pet happiness
  pet_info.happiness += 2;
  // Increase pet weight
  pet_info.weight += 1;

  showComment(randomComment('treat'), false);
  playAnimation('bounce');
  spawnEffects('🦴', 3);
  playSound([523, 659, 784]); // happy rising notes

  checkAndUpdatePetInfoInHtml();
}

function clickedPlayButton() {
  highlightButton($(this));

  // New behavior: the pet won't play if it doesn't have enough energy
  if (pet_info.energy < PLAY_ENERGY_COST) {
    refuseBecauseTired();
    return;
  }

  // Increase pet happiness
  pet_info.happiness += 3;
  // Decrease pet weight
  pet_info.weight -= 1;
  // Playing uses up energy
  pet_info.energy -= PLAY_ENERGY_COST;

  showComment(randomComment('play'), false);
  playAnimation('wiggle');
  spawnEffects('❤️', 4);
  playSound([659, 784, 988]);

  checkAndUpdatePetInfoInHtml();
}

function clickedExerciseButton() {
  highlightButton($(this));

  // New behavior: the pet won't exercise if it doesn't have enough energy
  if (pet_info.energy < EXERCISE_ENERGY_COST) {
    refuseBecauseTired();
    return;
  }

  // Decrease pet happiness
  pet_info.happiness -= 1;
  // Decrease pet weight
  pet_info.weight -= 2;
  // Exercise uses up a lot of energy
  pet_info.energy -= EXERCISE_ENERGY_COST;

  // If the pet just hit 0 happiness, let the user know it's sad
  if (pet_info.happiness <= 0) {
    showComment(randomComment('sad'), true);
    playAnimation('shake');
  } else {
    showComment(randomComment('exercise'), false);
    playAnimation('bounce');
  }
  spawnEffects('💦', 3);
  playSound([392, 330]); // tired falling notes

  checkAndUpdatePetInfoInHtml();
}

// New button: Nap. Restores energy and makes the pet a little happier.
function clickedNapButton() {
  highlightButton($(this));

  // If the pet already has full energy it doesn't want to nap
  if (pet_info.energy >= MAX_ENERGY) {
    showComment(randomComment('fullyRested'), false);
    playAnimation('wiggle');
    playSound([440]);
    return;
  }

  // Increase energy
  pet_info.energy += 40;
  // Napping makes the pet a little happier
  pet_info.happiness += 1;

  showComment(randomComment('nap'), false);
  spawnEffects('💤', 3);
  playSound([294, 262, 220]); // slow sleepy notes

  checkAndUpdatePetInfoInHtml();
}

// Shown when play or exercise is pressed without enough energy
function refuseBecauseTired() {
  showComment(randomComment('tooTired'), true);
  playAnimation('shake');
  playSound([220, 196]);
}

function checkAndUpdatePetInfoInHtml() {
  checkWeightAndHappinessBeforeUpdating();
  updatePetInfoInHtml();
}

// Bug fix: makes sure weight, happiness, and energy can never go below zero.
// Energy also can't go over 100 since it's shown as "out of 100".
function checkWeightAndHappinessBeforeUpdating() {
  if (pet_info.weight < 0) {
    pet_info.weight = 0;
  }
  if (pet_info.happiness < 0) {
    pet_info.happiness = 0;
  }
  if (pet_info.energy < 0) {
    pet_info.energy = 0;
  }
  if (pet_info.energy > MAX_ENERGY) {
    pet_info.energy = MAX_ENERGY;
  }
}

// Updates your HTML with the current values in your pet_info object
function updatePetInfoInHtml() {
  $('.name').text(pet_info['name']);
  $('.weight').text(pet_info['weight']);
  $('.happiness').text(pet_info['happiness']);
  $('.energy').text(pet_info['energy']);

  // Energy bar width matches the energy percent, and turns red when it's low
  $('.energy-fill').css('width', pet_info.energy + '%');
  $('.energy-fill').toggleClass('low', pet_info.energy < 25);

  // Pet picture gets gray when sad and faded when tired
  $('.pet-image').toggleClass('sad', pet_info.happiness === 0);
  $('.pet-image').toggleClass('tired', pet_info.energy === 0);

  $('.mood').text(getMood());
}

// Figures out a mood word based on happiness and energy
function getMood() {
  if (pet_info.happiness === 0) {
    return "Sad 😢";
  }
  if (pet_info.energy < 25) {
    return "Sleepy 😴";
  }
  if (pet_info.happiness >= 20) {
    return "Overjoyed 🤩";
  }
  if (pet_info.happiness >= 8) {
    return "Happy 😊";
  }
  return "Okay 🙂";
}

// Picks a random comment from one of the lists in petComments
function randomComment(type) {
  var list = petComments[type];
  return list[Math.floor(Math.random() * list.length)];
}

// Visual notification: puts the pet's comment in the speech bubble and fades it in.
// isWarning makes the bubble red for things like being too tired or sad.
function showComment(message, isWarning) {
  $('.speech-bubble')
    .stop(true, true)
    .hide()
    .text(pet_info.name + ": " + message)
    .toggleClass('warning', isWarning)
    .fadeIn(300);
}

/*
 * UNIQUE METHOD #2: .siblings()
 * ---------------------------------------------------------------
 * .siblings() returns all the elements that share the same parent as the
 * selected element, but NOT the element itself. All four action buttons
 * are inside the same .button-container div, so they are siblings.
 *
 * When a button is pressed, I give that button the "active" class so it
 * turns teal. Then I call $button.siblings() to grab the other three
 * buttons and give them the "dimmed" class so they fade out. That makes
 * it really clear which action you just picked. I didn't need to write
 * out the other three button names because .siblings() finds them for me.
 * After 700ms the highlight goes away.
 */
function highlightButton($button) {
  $button.addClass('active').removeClass('dimmed');
  $button.siblings().addClass('dimmed').removeClass('active');

  clearTimeout(highlightTimer);
  highlightTimer = setTimeout(function() {
    $('.button-container button').removeClass('active dimmed');
  }, 700);
}

// Plays a CSS animation on the pet image. The class gets removed first and
// the browser is forced to redraw, so the same animation can play twice in a row.
function playAnimation(animationClass) {
  var image = $('.pet-image');
  image.removeClass('bounce shake wiggle');
  void image[0].offsetWidth; // forces a reflow so the animation restarts
  image.addClass(animationClass);
}

// Adds a few floating emojis (bones, hearts, sweat, zzz) that float up and disappear
function spawnEffects(symbol, count) {
  var newEffects = []; // remember the ones made this time so only these get removed later

  for (var i = 0; i < count; i++) {
    var effect = $('<span class="effect"></span>').text(symbol);
    effect.css({
      left: (20 + Math.random() * 60) + '%',
      top: (40 + Math.random() * 30) + '%',
      animationDelay: (i * 0.15) + 's'
    });
    $('.effects').append(effect);
    newEffects.push(effect);
  }

  // Clean up the effects after they finish floating so the page doesn't fill up
  setTimeout(function() {
    for (var j = 0; j < newEffects.length; j++) {
      newEffects[j].remove();
    }
  }, 1200 + count * 150);
}

// Sound effects made with the Web Audio API (no sound files needed).
// Each number in the notes array is a frequency in Hz, played one after another.
function playSound(notes) {
  if (!$('.sound-checkbox').is(':checked')) {
    return; // sound is turned off
  }

  try {
    if (audioContext === null) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    var startTime = audioContext.currentTime;
    for (var i = 0; i < notes.length; i++) {
      var oscillator = audioContext.createOscillator();
      var volume = audioContext.createGain();

      oscillator.type = 'triangle';
      oscillator.frequency.value = notes[i];

      // Fade each note out quickly so it sounds like a little beep
      var noteStart = startTime + i * 0.12;
      volume.gain.setValueAtTime(0.15, noteStart);
      volume.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.11);

      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.12);
    }
  } catch (error) {
    // If the browser doesn't support Web Audio, just skip the sound
  }
}

// Makes one button per pet at the top of the page so you can switch between them
function buildPetPicker() {
  for (var i = 0; i < pets.length; i++) {
    var button = $('<button type="button"></button>')
      .text(pets[i].name)
      .attr('data-index', i);
    $('.pet-picker').append(button);
  }

  $('.pet-picker button').first().addClass('selected');

  $('.pet-picker button').click(function() {
    var index = Number($(this).attr('data-index'));

    // pet_info now points at the pet that was picked, so all the
    // button functions above automatically work on this pet
    pet_info = pets[index];

    $('.pet-picker button').removeClass('selected');
    $(this).addClass('selected');

    $('.pet-image').attr('src', pet_info.image);
    checkAndUpdatePetInfoInHtml();
    showComment("Hi, I'm " + pet_info.name + "! Want to hang out?", false);
    playAnimation('bounce');
  });
}
