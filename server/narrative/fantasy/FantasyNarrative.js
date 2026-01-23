import { Narrative, WorldBuilder } from '../NarrativeLoader.js';
import { EvolutionRules } from '../../engine/Evolution.js';
import { Item } from '../../engine/Entity.js';

/**
 * Example Fantasy Narrative
 * A simple fantasy world to demonstrate the engine
 */
export class FantasyNarrative extends Narrative {
  constructor() {
    super();
    this.metadata = {
      name: 'The Forgotten Realm',
      description: 'A classic fantasy adventure in a mystical realm',
      version: '1.0.0',
      author: 'Demo'
    };
  }

  /**
   * Build the fantasy world
   */
  buildWorld() {
    const builder = new WorldBuilder();

    builder.setMetadata({
      name: 'The Forgotten Realm',
      description: 'A mystical fantasy world filled with magic and mystery'
    });

    // Create locations
    builder
      .addLocation('town_square', 'Town Square',
        'A bustling town square with a fountain at its center. ' +
        'Merchants call out their wares, and adventurers gather to share tales. ' +
        'The cobblestone streets are worn smooth by countless footsteps.')

      .addLocation('tavern', 'The Prancing Pony Tavern',
        'A cozy tavern filled with the scent of roasted meat and ale. ' +
        'A warm fire crackles in the hearth, and wooden tables are scattered about. ' +
        'This is a popular gathering place for locals and travelers alike.')

      .addLocation('forest_entrance', 'Forest Entrance',
        'The edge of an ancient forest. Tall trees loom ahead, their branches ' +
        'forming a natural canopy that filters the sunlight. A narrow path ' +
        'leads deeper into the woods.')

      .addLocation('deep_forest', 'Deep Forest',
        'Deep within the ancient forest, the air is thick with mystery. ' +
        'Moss covers ancient stones, and strange sounds echo through the trees. ' +
        'A sense of magic permeates this place.')

      .addLocation('crystal_cave', 'Crystal Cave',
        'A magnificent cave filled with glowing crystals that cast ethereal light ' +
        'across the walls. The crystals hum with ancient power, and the cave ' +
        'seems to pulse with magical energy.')

      .addLocation('mountain_path', 'Mountain Path',
        'A winding path up the mountainside. The air grows thinner and colder ' +
        'as the elevation increases. Below, you can see the town and forest ' +
        'spreading out like a painted map.')

      .addLocation('ancient_ruins', 'Ancient Ruins',
        'Crumbling stone structures covered in vines and moss. These ruins ' +
        'whisper of a civilization long past. Strange symbols are carved into ' +
        'weathered stone pillars.')

      .addLocation('wizard_tower', 'Wizard\'s Tower',
        'A tall stone tower rising into the clouds. Magical energy crackles ' +
        'around its peak, and arcane symbols glow faintly on its walls. ' +
        'This is clearly the dwelling of a powerful mage.');

    // Connect locations
    builder
      .connect('town_square', 'north', 'tavern')
      .connect('town_square', 'east', 'forest_entrance')
      .connect('town_square', 'west', 'mountain_path')
      .connect('forest_entrance', 'north', 'deep_forest')
      .connect('deep_forest', 'east', 'crystal_cave')
      .connect('deep_forest', 'west', 'ancient_ruins')
      .connect('mountain_path', 'up', 'wizard_tower');

    // Set starting location
    builder.setStartLocation('town_square');

    // Add items
    builder
      .addItem('tavern', {
        name: 'Rusty Key',
        description: 'An old rusty key with strange markings. It looks like it might open something important.',
        isPortable: true,
        tags: ['key', 'metal']
      })
      .addItem('deep_forest', {
        name: 'Healing Herb',
        description: 'A rare herb known for its restorative properties. It glows faintly with a green aura.',
        isPortable: true,
        tags: ['herb', 'resource', 'consumable']
      })
      .addItem('deep_forest', {
        name: 'Healing Herb',
        description: 'A rare herb known for its restorative properties. It glows faintly with a green aura.',
        isPortable: true,
        tags: ['herb', 'resource', 'consumable']
      })
      .addItem('crystal_cave', {
        name: 'Crystal Shard',
        description: 'A fragment of glowing crystal that pulses with magical energy. It feels warm to the touch.',
        isPortable: true,
        tags: ['crystal', 'magical', 'valuable']
      })
      .addItem('ancient_ruins', {
        name: 'Ancient Tome',
        description: 'A weathered book filled with incomprehensible symbols and diagrams. ' +
                    'It seems to describe powerful magic.',
        isPortable: true,
        tags: ['book', 'magical', 'knowledge']
      })
      .addItem('town_square', {
        name: 'Wooden Sword',
        description: 'A simple wooden practice sword. Not very effective, but better than nothing.',
        isPortable: true,
        tags: ['weapon', 'wooden']
      })
      .addItem('wizard_tower', {
        name: 'Staff of Power',
        description: 'A magnificent staff carved from ancient wood and topped with a glowing gem. ' +
                    'Immense power radiates from it.',
        isPortable: false,
        tags: ['weapon', 'magical', 'artifact']
      });

    // Add NPCs
    builder
      .addNPC('tavern', {
        name: 'Innkeeper Martha',
        description: 'A kindly older woman who runs the tavern. She has a warm smile and knows all the local gossip.',
        dialogue: [
          'Welcome to the Prancing Pony! Care for a drink?',
          'I heard strange noises from the forest last night...',
          'The wizard in the tower hasn\'t been seen in weeks. Folks are getting worried.'
        ],
        behavior: 'static'
      })
      .addNPC('town_square', {
        name: 'Guard Captain',
        description: 'A stern-looking warrior in polished armor. He keeps a watchful eye on the square.',
        dialogue: [
          'Stay out of trouble, adventurer.',
          'The ancient ruins are dangerous. Many who enter never return.',
          'We could use brave souls to investigate the forest disturbances.'
        ],
        behavior: 'static'
      })
      .addNPC('deep_forest', {
        name: 'Mysterious Stranger',
        description: 'A hooded figure lurking in the shadows. Their face is hidden, but their presence is unsettling.',
        dialogue: [
          'The crystals... they call to me...',
          'Seek the truth in the ruins, if you dare.',
          'Magic flows through these woods like water through a stream.'
        ],
        behavior: 'wandering'
      })
      .addNPC('ancient_ruins', {
        name: 'Ancient Guardian',
        description: 'A spectral figure bound to protect these ruins. It shimmers with otherworldly light.',
        dialogue: [
          'Who dares disturb this sacred place?',
          'Knowledge comes at a price, mortal.',
          'The old ways are not forgotten, merely sleeping.'
        ],
        behavior: 'guardian'
      });

    return builder.build();
  }

  /**
   * Get evolution rules for this narrative
   */
  getEvolutionRules() {
    return [
      // Day/night cycle
      EvolutionRules.timeBased(
        'day_night_cycle',
        'Day/Night Cycle',
        'The world transitions between day and night',
        20, // Every 20 ticks
        (world) => {
          const isDaytime = Math.floor(world.worldTime / 20) % 2 === 0;
          world.locations.forEach(location => {
            location.properties.isDaytime = isDaytime;
            location.properties.timeOfDay = isDaytime ? 'day' : 'night';
          });
          console.log(`Time changed to ${isDaytime ? 'day' : 'night'}`);
        }
      ),

      // Resource respawn
      EvolutionRules.timeBased(
        'herb_respawn',
        'Healing Herb Respawn',
        'Healing herbs regrow in the forest',
        50, // Every 50 ticks
        (world) => {
          const forest = world.getLocation('deep_forest');
          if (!forest) return;

          // Count existing herbs
          const herbCount = world.getEntitiesInLocation('deep_forest', 'item')
            .filter(item => item.hasTag('herb')).length;

          // Spawn new herbs if below threshold
          if (herbCount < 3) {
            const newHerb = new Item({
              name: 'Healing Herb',
              description: 'A rare herb known for its restorative properties. It glows faintly with a green aura.',
              isPortable: true,
              tags: ['herb', 'resource', 'consumable']
            });
            world.addEntity(newHerb, 'deep_forest');
            console.log('A healing herb has regrown in the forest');
          }
        }
      ),

      // Random event: wandering merchant
      EvolutionRules.randomEvent(
        'wandering_merchant',
        'Wandering Merchant',
        'A traveling merchant appears in town',
        0.05, // 5% chance per tick
        (world) => {
          const merchant = world.getEntitiesInLocation('town_square', 'npc')
            .find(npc => npc.name === 'Wandering Merchant');

          if (!merchant) {
            // Merchant not present, maybe spawn them in future iteration
            console.log('A wandering merchant has arrived in town!');
          }
        }
      ),

      // Mysterious stranger migration
      EvolutionRules.timeBased(
        'stranger_movement',
        'Stranger Movement',
        'The mysterious stranger wanders through the forest',
        15, // Every 15 ticks
        (world) => {
          const stranger = Array.from(world.entities.values())
            .find(e => e.name === 'Mysterious Stranger');

          if (stranger) {
            const forestLocations = ['forest_entrance', 'deep_forest', 'ancient_ruins'];
            const currentIndex = forestLocations.indexOf(stranger.locationId);
            const nextIndex = (currentIndex + 1) % forestLocations.length;
            world.moveEntity(stranger.id, forestLocations[nextIndex]);
          }
        }
      )
    ];
  }

  /**
   * Register custom commands for this narrative
   */
  registerCustomCommands(actionHandler) {
    // Example: custom "meditate" command in crystal cave
    actionHandler.registerCommand('meditate', function(player) {
      if (player.locationId === 'crystal_cave') {
        return {
          success: true,
          message: 'You sit cross-legged on the cave floor and meditate. ' +
                  'The crystals resonate with your thoughts, filling you with peace and clarity.',
          data: { broadcast: `${player.name} meditates among the crystals.` }
        };
      } else {
        return {
          success: false,
          message: 'This is not a suitable place for meditation.'
        };
      }
    });
  }
}
