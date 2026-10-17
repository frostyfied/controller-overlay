using System;
using System.Runtime.InteropServices;
using System.Threading;

namespace XInputBridge {
    [StructLayout(LayoutKind.Sequential)]
    public struct XINPUT_GAMEPAD {
        public ushort wButtons;
        public byte bLeftTrigger;
        public byte bRightTrigger;
        public short sThumbLX;
        public short sThumbLY;
        public short sThumbRX;
        public short sThumbRY;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct XINPUT_STATE {
        public uint dwPacketNumber;
        public XINPUT_GAMEPAD Gamepad;
    }

    class Program {
        [DllImport("xinput1_4.dll", EntryPoint = "XInputGetState")]
        private static extern int XInputGetState14(int dwUserIndex, ref XINPUT_STATE pState);

        [DllImport("xinput1_3.dll", EntryPoint = "XInputGetState")]
        private static extern int XInputGetState13(int dwUserIndex, ref XINPUT_STATE pState);

        [DllImport("xinput9_1_0.dll", EntryPoint = "XInputGetState")]
        private static extern int XInputGetState910(int dwUserIndex, ref XINPUT_STATE pState);

        private static int GetState(int userIndex, ref XINPUT_STATE state) {
            try { return XInputGetState14(userIndex, ref state); } catch {}
            try { return XInputGetState13(userIndex, ref state); } catch {}
            try { return XInputGetState910(userIndex, ref state); } catch {}
            return -1;
        }

        static void Main(string[] args) {
            XINPUT_STATE state = new XINPUT_STATE();
            int lastPacket = -1;
            bool wasConnected = false;
            int activeSlot = -1;

            var stdout = Console.OpenStandardOutput();
            var utf8 = System.Text.Encoding.UTF8;

            while (true) {
                // Check current active slot or search across slots 0..3
                bool found = false;
                if (activeSlot >= 0 && GetState(activeSlot, ref state) == 0) {
                    found = true;
                } else {
                    for (int i = 0; i < 4; i++) {
                        if (GetState(i, ref state) == 0) {
                            activeSlot = i;
                            found = true;
                            break;
                        }
                    }
                }

                if (found) {
                    if (!wasConnected || (int)state.dwPacketNumber != lastPacket) {
                        lastPacket = (int)state.dwPacketNumber;
                        wasConnected = true;

                        // Output compact JSON line
                        string json = "{\"c\":1,\"s\":" + activeSlot +
                                      ",\"b\":" + state.Gamepad.wButtons +
                                      ",\"lt\":" + state.Gamepad.bLeftTrigger +
                                      ",\"rt\":" + state.Gamepad.bRightTrigger +
                                      ",\"lx\":" + state.Gamepad.sThumbLX +
                                      ",\"ly\":" + state.Gamepad.sThumbLY +
                                      ",\"rx\":" + state.Gamepad.sThumbRX +
                                      ",\"ry\":" + state.Gamepad.sThumbRY + "}\n";

                        byte[] bytes = utf8.GetBytes(json);
                        stdout.Write(bytes, 0, bytes.Length);
                        stdout.Flush();
                    }
                } else {
                    if (wasConnected) {
                        wasConnected = false;
                        lastPacket = -1;
                        activeSlot = -1;
                        byte[] bytes = utf8.GetBytes("{\"c\":0}\n");
                        stdout.Write(bytes, 0, bytes.Length);
                        stdout.Flush();
                    }
                }

                Thread.Sleep(16); // 60Hz polling
            }
        }
    }
}
