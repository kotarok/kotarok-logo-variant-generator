import {v} from '../src/geometry.js';
import {original} from '../src/generator.js';
const h=y=>[v(-1,y),v(1,y)],vert=x=>[v(x,-1),v(x,1)];
// Expected counts are explicitly recorded, not regenerated from the current engine.
export const cases=[
 {name:'blank',cuts:[],square:{faces:1,corners:4},circle:{faces:1,corners:0}},
 {name:'horizontal center',cuts:[h(0)],square:{faces:2,corners:8},circle:{faces:2,corners:4}},
 {name:'vertical center',cuts:[vert(0)],square:{faces:2,corners:8},circle:{faces:2,corners:4}},
 {name:'horizontal offset',cuts:[h(.5)],square:{faces:2,corners:8},circle:{faces:2,corners:4}},
 {name:'vertical offset',cuts:[vert(-.5)],square:{faces:2,corners:8},circle:{faces:2,corners:4}},
 {name:'perpendicular cross',cuts:[h(0),vert(0)],square:{faces:4,corners:16},circle:{faces:4,corners:12}},
 {name:'parallel strips',cuts:[h(-.5),h(.5)],square:{faces:3,corners:12},circle:{faces:3,corners:8}},
 {name:'60 degree through',cuts:[[v(-1/Math.sqrt(3),-1),v(1/Math.sqrt(3),1)]],square:{faces:2,corners:8},circle:{faces:2,corners:4}},
 {name:'logo construction',cuts:original(),square:{faces:5,corners:21},circle:{faces:5,corners:17}},
 {name:'interior slit',cuts:[[v(0,0),v(.5,0)]],square:{faces:1,corners:4},circle:{faces:1,corners:0}}
];
