// The bus road from Kannur to Azhikkal: every stop in order, with its real name and position.
// [id, English, Malayalam, latitude, longitude, side of the waiting place when leaving Kannur (1 left, -1 right)]
// `pin` is where a bus joins the road when that is not simply the nearest point.
// Names and positions were checked against public maps. `~` marks a stop placed from the local place name.
export const STOPS = [
  ['old', 'Old Bus Stand', 'പഴയ ബസ് സ്റ്റാൻഡ്', 11.87615, 75.36616, 1, '', [11.87580, 75.36604]],
  ['kovil', 'Muneeswaran Kovil', 'മുനീശ്വരൻ കോവിൽ', 11.87340, 75.36497, 1],
  ['paul', 'J.S. Paul Junction', 'ജെ.എസ്. പോൾ ജങ്ഷൻ', 11.87211, 75.36363, 1],
  ['hosp', 'Sreechand Hospital', 'ശ്രീചന്ദ് ആശുപത്രി', 11.87120, 75.35973, 1],
  ['palam', 'Padannapalam', 'പടന്നപ്പാലം', 11.87688, 75.35803, -1],
  ['chaladS', 'Chalad South', 'ചാലാട് സൗത്ത്', 11.88053, 75.35493, 1],
  ['chalad', 'Chalad Juma Masjid', 'ചാലാട് ജുമാ മസ്ജിദ്', 11.88262, 75.35331, -1],
  ['ambalam', 'Ambalam Road', 'അമ്പലം റോഡ്', 11.88514, 75.35239, 1],
  ['manal', 'Manal', 'മണൽ', 11.88997, 75.35115, -1],
  ['otta', 'Ottathengu', 'ഒറ്റത്തെങ്ങ്', 11.89281, 75.35075, 1],
  ['mahatma', 'Mahatma Road', 'മഹാത്മാ റോഡ്', 11.89679, 75.34959, -1],
  ['alavil', 'Alavil Junction', 'അലവിൽ ജങ്ഷൻ', 11.89874, 75.34921, 1],
  ['kallada', 'Kalladathodu', 'കല്ലടത്തോട്', 11.90140, 75.34697, -1],
  ['colony', 'Colony Gate', 'കോളനി ഗേറ്റ്', 11.90396, 75.34499, 1],
  ['poothS', 'Poothappara South', 'പൂതപ്പാറ സൗത്ത്', 11.90763, 75.34336, 1],
  ['pooth', 'Poothappara', 'പൂതപ്പാറ', 11.91099, 75.34200, -1],
  ['thekk', 'Thekkanmar Kandi', 'തെക്കന്മാർകണ്ടി', 11.91461, 75.34017, -1],
  ['village', 'Village Office', 'വില്ലേജ് ഓഫീസ്', 11.91654, 75.33777, -1],
  ['vankula', 'Vankulathuvayal', 'വൻകുളത്തുവയൽ', 11.91907, 75.33582, 1],
  ['olada', 'Oladathazha', 'ഓലാടത്താഴ', 11.92465, 75.33395, 1, '~'],
  ['moonnu', 'Moonnunirathu', 'മൂന്നുനിരത്ത്', 11.93002, 75.32877, 1],
  ['kappa', 'Kappakkadavu Vayanasala', 'കപ്പക്കടവ് വായനശാല', 11.93501, 75.32259, 1],
  ['pamba', 'Pambadiyal', 'പാമ്പാടിയാൽ', 11.94088, 75.30890, 1, '~'],
  ['azhikkal', 'Azhikkal Bus Stand', 'അഴീക്കൽ ബസ് സ്റ്റാൻഡ്', 11.94380, 75.30526, -1, '', [11.943713, 75.305287, 1]],
].map(([id, en, ml, lat, lon, sd, guess, pin]) => ({ id, en, ml, lat, lon, sd, guess: !!guess, pin }));
