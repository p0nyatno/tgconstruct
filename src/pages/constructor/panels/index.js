import TgUpdatePanel from "./events/tgUpdatePanel";
import TgSendMessagePanel from "./events/tgSendMessagePanel";
import TgCommandPanel from "./events/tgCommandPanel";
import AddCommandPanel from "./events/tgAddCommandPanel";
import RemoveCommandPanel from "./events/tgRemoveCommandPanel";
import TgCallbackPanel from "./events/tgCallbackPanel";
import TgUserOutputPanel from "./events/tgUserOutputPanel";



import TextStaticPanel from "./variables/textStaticPanel";
import IfPanel from "./logic/ifPanel";

import DebugPanel from "./utility/debugPanel";

// Новые панели
import StringEqualsPanel from "./strings/stringEqualsPanel";
import StringContainsPanel from "./strings/stringContainsPanel";
import StringRegexPanel from "./strings/stringRegexPanel";
import ConcatPanel from "./strings/concatPanel";
import SubstringPanel from "./strings/substringPanel";
import StringSplitPanel from "./strings/stringSplitPanel";
import StringReplacePanel from "./strings/stringReplacePanel";
import StringTemplatePanel from "./strings/stringTemplatePanel";

import MathPanel from "./math/mathPanel";
import DividePanel from "./math/dividePanel";
import AddPanel from "./math/addPanel";
import SubtractPanel from "./math/subtractPanel";
import MultiplyPanel from "./math/multiplyPanel";
import RandomNumberPanel from "./math/randomNumberPanel";

import NumberStaticPanel from "./variables/numberStaticPanel";
import ConstantPanel from "./variables/constantPanel";
import RandomChoicePanel from "./random/randomChoicePanel";
import CoinFlipPanel from "./random/coinFlipPanel";

import InvertExecPanel from "./logic/invertExecPanel";
import AndExecPanel from "./logic/andExecPanel";
import OrExecPanel from "./logic/orExecPanel";
import SetVariablePanel from "./variables/setVariablePanel";
import DeleteVariablePanel from "./variables/deleteVariablePanel"
import VariableExistsPanel from "./variables/variableExistsPanel";

import NumberComparePanel from "./checker/numberComparePanel";
import TgButtonsPanel from "./events/tgButtonsPanel";
import ElseExecPanel from "./logic/elseExecPanel";
import TgEditMessagePanel from "./events/tgEditMessagePanel";
import TgDeleteMessagePanel from "./events/tgDeleteMessagePanel";
import TgSetKeyboardPanel from "./events/tgSetKeyboardPanel";
import TgRemoveKeyboardPanel from "./events/tgRemoveKeyboardPanel";

import JsonGetPanel from "./json/jsonGetPanel";
import JsonFlattenPanel from "./json/jsonFlattenPanel";
import JsonParsePanel from "./json/jsonParsePanel";
import JsonStringifyPanel from "./json/jsonStringifyPanel";
import TgFetchPanel from "./events/tgFetchPanel";
import WsListenerPanel from "./events/wssListenerPanel";

// Массивы
import ArrayPushPanel from "./arrays/arrayPushPanel";
import ArrayPopPanel from "./arrays/arrayPopPanel";
import ArrayGetPanel from "./arrays/arrayGetPanel";
import ArrayLengthPanel from "./arrays/arrayLengthPanel";
import ArrayRemovePanel from "./arrays/arrayRemovePanel";
import ArrayJoinPanel from "./arrays/arrayJoinPanel";
import ArrayIncludesPanel from "./arrays/arrayIncludesPanel";
import ArraySetPanel from "./arrays/arraySetPanel";
import ForeachPanel from "./arrays/forEachPanel";


// Управление потоком
import DelayPanel from "./flow/delayPanel";



export const PanelRegistry = {
  // Telegram
  tg_update: TgUpdatePanel,
  tg_send_message: TgSendMessagePanel,
  tg_command: TgCommandPanel,
  tg_add_command: AddCommandPanel,
  tg_remove_command: RemoveCommandPanel,
  tg_buttons: TgButtonsPanel,
  tg_callback_input: TgCallbackPanel,
  tg_user_output: TgUserOutputPanel,
  tg_edit_message: TgEditMessagePanel,
  tg_delete_message: TgDeleteMessagePanel,
  tg_set_keyboard: TgSetKeyboardPanel,
  tg_remove_keyboard: TgRemoveKeyboardPanel,

  // Logic / text
  text_static: TextStaticPanel,
  logic_if: IfPanel,

  // Existing
  divide: DividePanel,
  debug: DebugPanel,

  // String operations
  string_equals: StringEqualsPanel,
  string_contains: StringContainsPanel,
  string_regex: StringRegexPanel,
  concat: ConcatPanel,
  substring: SubstringPanel,
  string_split: StringSplitPanel,
  string_replace: StringReplacePanel,
  string_template: StringTemplatePanel,

  // Math operations
  math_operation: MathPanel,
  add: AddPanel,
  subtract: SubtractPanel,
  multiply: MultiplyPanel,
  random_number: RandomNumberPanel,

  // Static values
  number_static: NumberStaticPanel,
  constant: ConstantPanel,
  set_variable: SetVariablePanel,
  delete_variable: DeleteVariablePanel,
  variable_exists: VariableExistsPanel,

  // Utilities / random
  random_choice: RandomChoicePanel,
  coin_flip: CoinFlipPanel,

  // Logic
  inverse: InvertExecPanel,
  and_exec: AndExecPanel,
  or_exec: OrExecPanel,
  else_exec: ElseExecPanel,

  // Checkers
  number_compare: NumberComparePanel,

  // JSON
  json_parse: JsonParsePanel,
  json_get: JsonGetPanel,
  json_stringify: JsonStringifyPanel,
  json_flatten: JsonFlattenPanel,

  fetch_panel: TgFetchPanel,
  ws_listener: WsListenerPanel,

  // Arrays
  array_push: ArrayPushPanel,
  array_pop: ArrayPopPanel,
  array_get: ArrayGetPanel,
  array_length: ArrayLengthPanel,
  array_remove: ArrayRemovePanel,
  array_join: ArrayJoinPanel,
  for_each: ForeachPanel,
  array_includes: ArrayIncludesPanel,
  array_set: ArraySetPanel,

  // Flow control
  delay: DelayPanel,
};