//-----------------------------------------------------------------------------

// Test 4



#define STRICT
#define DIRECTINPUT_VERSION 0x0800



//-----------------------------------------------------------------------------
// Include these files
#include <Windows.h>	// Windows library (for window functions, menus, dialog boxes, etc)
#include <d3dx9.h>		// Direct 3D library (for all Direct 3D funtions).
#include <dinput.h>		// Direct Input library (for Direct Input functions)
#include <stdio.h>

#include <iostream.h>
#include <fstream.h>

#include <math.h>

#include "camera.h"

#include "d3dfont.h"

#include "ddPhysics.h"
#include "ddCurves.h"



//-----------------------------------------------------------------------------

// Global variables



LPDIRECTINPUT8			g_pDI				= NULL; // Point to the Direct Input object
LPDIRECTINPUTDEVICE8	g_pDIMouseDevice	= NULL; // The Direct Input mouse device.
LPDIRECTINPUTDEVICE8    g_pDIKeyboardDevice = NULL; // The Direct Input keyboard device.


LPDIRECT3D9             g_pD3D           = NULL; // Used to create the D3DDevice
LPDIRECT3DDEVICE9       g_pd3dDevice     = NULL; // The rendering device

#include "ddLine.h"

ddLine lineTest;

#include "XMeshClass.h"


MESHCLASS g_Mesh;
MESHCLASS g_CityMesh;

// Function Prototypes

void WINAPI CleanUpDirectInput();



CD3DFont *g_Arial_10_Bold_Font;   // The font for instruction text.


LPD3DXMESH BoxMesh		= NULL, SphereMesh	= NULL;

MESHCLASS ArrowMesh;



D3DXMATRIX TranslateMat;

D3DMATERIAL9 Mtl;



// Function Prototypes

void WINAPI CleanUpDirectInput();

void CleanUp();


float g_time = 0.0f;

bool g_bouncy = false;



ddPysVelocity3 ddBall;


Camera TheCamera(Camera::AIRCRAFT);
float g_CamSpeed = 1.0f;
int g_CamLook = 0;



////////////////////////////////////////////////////
//     To use

#include "city\ddTheCity.h"
ddTheCity g_TheCity;

#include "dragon\ddDragon.h"
ddDragon g_TheDragons[6];

//
////////////////////////////////////////////////////



////////////
// Editor controls

int g_editorMode = 1;		// 0 = Browse,  1 = Curve,  2 = Bounding

bool g_bKeyDown = false;

  // Curve 

ddCrvPath theCurves;

bool g_ViewAllCurves = false;

int g_iCurEditCurve = 0;				// Current selected curve
int g_iCurEditCP = 0;					// Current selected control point of current curve
ddCrvPathLink *g_pCurveAttachTo;
bool g_bCurveAttach = false;			// When true, the program is waiting for user to select 
										//  a curve to attach the preselected curve to
//												#1          #2       #3
//										 ------------|-----------|----------
//                                                    \_________/
//														  #4
//
//											..here g_bCurveAttach was set to true whilst curve #1 was selected,
//												the 'insert' button was then pressed whilst curve #3 was selected.
//											    When curve #4 was select, the 'attach' button was pressed, then
//												curve #3 selected and the 'attach' button was pressed again.


  // Bounding Object
#define MAX_BOUNDING_BOXES 256
ddPysBoundBox3 theBoxes[MAX_BOUNDING_BOXES];
int g_iCurEditBound = 0;
int g_iTotEditBox = 1;

ddPysBoundBox3 boundCam;




//-----------------------------------------------------------------------------
// Initialise Direct 3D.
// Requires a handle to the window in which the graphics will be drawn.

HRESULT SetupD3D(HWND hWnd)
{

    // Create the D3D object.

    if (NULL == (g_pD3D = Direct3DCreate9(D3D_SDK_VERSION))) return E_FAIL;



    // Set up the structure used to create the D3DDevice

    D3DPRESENT_PARAMETERS d3dpp;

    ZeroMemory(&d3dpp, sizeof(d3dpp));
    d3dpp.Windowed = TRUE;
    d3dpp.SwapEffect = D3DSWAPEFFECT_DISCARD;
    d3dpp.BackBufferFormat = D3DFMT_UNKNOWN;
    d3dpp.EnableAutoDepthStencil = TRUE;
    d3dpp.AutoDepthStencilFormat = D3DFMT_D16;



    // Create the D3DDevice

    if (FAILED(g_pD3D -> CreateDevice(D3DADAPTER_DEFAULT, D3DDEVTYPE_HAL, hWnd,
                                      D3DCREATE_SOFTWARE_VERTEXPROCESSING,
                                      &d3dpp, &g_pd3dDevice)))
    {
        return E_FAIL;
    }
   

	// Enable the Z buffer, since we're dealing with 3D geometry.
	g_pd3dDevice -> SetRenderState(D3DRS_ZENABLE, D3DZB_TRUE);


	// Enable the lighting.
	g_pd3dDevice -> SetRenderState(D3DRS_LIGHTING, TRUE);

	// Default data
	theCurves.addTail();
	theCurves.curCurve->bezier.ContP[0] = D3DXVECTOR3(0.0f, 0.0f, 0.0f);
	theCurves.curCurve->bezier.ContP[1] = D3DXVECTOR3(0.0f, 0.0f, 0.0f);
	theCurves.curCurve->bezier.ContP[2] = D3DXVECTOR3(0.0f, 0.0f, 0.0f);
	theCurves.curCurve->bezier.ContP[3] = D3DXVECTOR3(0.0f, 0.0f, 0.0f);

	// Bounding data
	theBoxes[0].m_fBox[0][0] = 0.0f;
	theBoxes[0].m_fBox[0][1] = 20.0f;
	theBoxes[0].m_fBox[1][0] = 0.0f;
	theBoxes[0].m_fBox[1][1] = 20.0f;
	theBoxes[0].m_fBox[2][0] = 0.0f;
	theBoxes[0].m_fBox[2][1] = 20.0f;

	boundCam.m_fBox[0][0] = -1.0f;
	boundCam.m_fBox[0][1] = 1.0f;
	boundCam.m_fBox[1][0] = -1.0f;
	boundCam.m_fBox[1][1] = 1.0f;
	boundCam.m_fBox[2][0] = -1.0f;
	boundCam.m_fBox[2][1] = 1.0f;

	////////////////
	//
	g_TheCity.Init(1.0f);
	g_TheDragons[0].Spawn("curve1.dat","dragon\\");
	g_TheDragons[1].Spawn("curve2.dat","dragon\\");
	g_TheDragons[2].Spawn("curve3.dat","dragon\\");
	g_TheDragons[3].Spawn("curve1.dat","dragon\\");
	g_TheDragons[4].Spawn("curve1.dat","dragon\\");
	g_TheDragons[5].Spawn("curve1.dat","dragon\\");
	//
	/////////////

	TheCamera.fly(20.f);
	TheCamera.walk(10.f);


	// Setup font
	g_Arial_10_Bold_Font = new CD3DFont( _T("Arial"), 10, D3DFONT_BOLD);
	g_Arial_10_Bold_Font -> InitDeviceObjects(g_pd3dDevice);
	g_Arial_10_Bold_Font -> RestoreDeviceObjects();

	lineTest.Init();

	//



    return S_OK;
}



//-----------------------------------------------------------------------------

// Terminate Direct Input and clean up...



void WINAPI CleanUpDirectInput() 
{ 

    if (g_pDI) 
    { 

		if (g_Arial_10_Bold_Font != NULL) delete g_Arial_10_Bold_Font;


        // Release the mouse.
		if (g_pDIMouseDevice) 
        { 

			// Always unacquire device before calling Release(). 

            g_pDIMouseDevice -> Unacquire(); 

            g_pDIMouseDevice -> Release();

            g_pDIMouseDevice = NULL; 

        } 

        

		// Releas the keyboard

		if (g_pDIKeyboardDevice) 
        { 
			// Always unacquire device before calling Release(). 
            g_pDIKeyboardDevice -> Unacquire(); 
            g_pDIKeyboardDevice -> Release();
            g_pDIKeyboardDevice = NULL; 
        }
	

		// Release the Direct Input Object.
		g_pDI -> Release();
        g_pDI = NULL;
    } 
} 



//------------------------------------------------------------------------------

// Initialise Direct Input



bool WINAPI SetupDirectInput(HINSTANCE g_hinst, HWND g_hwndMain)
{ 

    HRESULT hr; 



    // Create the DirectInput object. 

    hr = DirectInput8Create(g_hinst, DIRECTINPUT_VERSION, IID_IDirectInput8, (void**)&g_pDI, NULL);

    if FAILED(hr) return FALSE;



	// Initialise the mouse...



    // Retrieve a pointer to an IDirectInputDevice8 interface for the mouse.

    hr = g_pDI -> CreateDevice(GUID_SysMouse, &g_pDIMouseDevice, NULL);

    if FAILED(hr) 

    {

        CleanUpDirectInput();

        return FALSE; 

    }



    // Now that you have an IDirectInputDevice8 interface, get 
    // ready to use it. 

    // Set the data format using the predefined mouse data format.
    hr = g_pDIMouseDevice -> SetDataFormat(&c_dfDIMouse2);
    if FAILED(hr) 
    {
        CleanUpDirectInput(); // Terminate Direct Input initialisation if an error is detected.
        return FALSE; 
    }


    // Set the cooperative level 
    hr = g_pDIMouseDevice -> SetCooperativeLevel(g_hwndMain, DISCL_FOREGROUND | DISCL_EXCLUSIVE);
    if FAILED(hr) 
    { 
        CleanUpDirectInput();
        return FALSE; 
    }


	g_pDIMouseDevice -> Acquire();


	// Now, initialise the keyboard...


    // Retrieve a pointer to an IDirectInputDevice8 interface.
    hr = g_pDI -> CreateDevice(GUID_SysKeyboard, &g_pDIKeyboardDevice, NULL);
    if FAILED(hr) 
    { 
        CleanUpDirectInput();
        return FALSE;
    } 


    // Set the data format using the predefined mouse data format.
    hr = g_pDIKeyboardDevice -> SetDataFormat(&c_dfDIKeyboard); 


    if FAILED(hr) 
    { 
        CleanUpDirectInput(); // Terminate Direct Input initialisation if an error is detected.
        return FALSE;
    } 


    // Set the cooperative level 
    hr = g_pDIKeyboardDevice -> SetCooperativeLevel(g_hwndMain, DISCL_FOREGROUND | DISCL_NONEXCLUSIVE); 
    if FAILED(hr) 
    { 
        CleanUpDirectInput();
        return FALSE; 
    } 


    return TRUE; 

}



//-----------------------------------------------------------------------------

// Process mouse inputs.



void WINAPI ProcessMouseInput()

{

    HRESULT       hr;

    DIMOUSESTATE2 MouseState;      // DirectInput mouse state structure


    if (g_pDIMouseDevice != NULL)
	{

		// Get the input's device state and store it in 'MouseState'

	    ZeroMemory(&MouseState, sizeof(MouseState));

		hr = g_pDIMouseDevice -> GetDeviceState(sizeof(DIMOUSESTATE2), &MouseState);

		if (FAILED(hr))
		{
			// DirectInput may be telling us that the input stream has been
			//interrupted.  We aren't tracking any state between polls, so
			// we don't have any special reset that needs to be done.
			//We just re-acquire and try again.
       

			// If input is lost, then try to acquire and keep trying until acquired...
			hr = g_pDIMouseDevice -> Acquire();

			while (hr == DIERR_INPUTLOST)
			{
				hr = g_pDIMouseDevice -> Acquire();
			}

			hr = g_pDIMouseDevice -> GetDeviceState(sizeof(DIMOUSESTATE2), &MouseState);
		}

		// If the mouse has been moved then update the rectangle's co-ordinates.
		// If the mous etate signales a change (i.e. not zero) then the co-ordinates
		// can be updated.
		if (MouseState.lY != 0)
		{
			TheCamera.pitch(0.01f * MouseState.lY);
		}

		if (MouseState.lX != 0)
		{
			TheCamera.yaw(0.01f * MouseState.lX);
		}

		if (MouseState.lZ != 0)
		{
			TheCamera.yaw(0.01f * MouseState.lX);
		}

		if (MouseState.rgbButtons[0] != 0)
		{
			g_CamLook = 1;
		}
		else
		{
			g_CamLook = 0;
		}

	}
}


//------------------------------------------------------------------------------------------
// Process keyboard inputs...


void WINAPI ProcessKeyboardInput() 
{ 
	// Define a macro to represent the key detection predicate.

	/*	Current keys being used
		
		  Up/Down/Left/Right arrows			-  camera rotation
		  Shift								-  camera move up
		  Control							-  camera move down

		  Space								-  move curve control point

		  H/J								-  set bounding box upper/lower

		  		  	
		

	*/	


	#define KEYDOWN(name, key) (name[key] & 0x80) 

	D3DXVECTOR3 pos;
	D3DXVECTOR3 pos2;
	bool bTemp;
	int n;
	int nLen;
	int iAns;		
	char* cFile = "curves.dat";

	FILE* fp;

 	// Create a buffer (memory space) to contain the key press data from the keyboard.

	char     buffer[256];

	HRESULT  hr;


    // Clear the keyboard data buffer - just in case.

	ZeroMemory(buffer, 256);



    // What is the current state of the keyboard?
	hr = g_pDIKeyboardDevice -> GetDeviceState(sizeof(buffer),(LPVOID)&buffer); 
	if FAILED(hr) 
	{ 
		// If this failed, the device has probably been lost.
		// Check for (hr == DIERR_INPUTLOST) and attempt to reacquire it here.
		hr = g_pDIKeyboardDevice -> Acquire();
        while (hr == DIERR_INPUTLOST)
		{
			hr = g_pDIKeyboardDevice -> Acquire();
		}
		hr = g_pDIKeyboardDevice -> GetDeviceState(sizeof(buffer),(LPVOID)&buffer); 
	} 



	// Have the specific keys been pressed?

	if (KEYDOWN(buffer, DIK_Q))
	{
		// 'Q' has been pressed - so tell the application to exit.
		PostQuitMessage(0);
	}


	if (KEYDOWN(buffer, DIK_UP))
	{
		TheCamera.walk(g_CamSpeed);		
	}


	if (KEYDOWN(buffer, DIK_DOWN))
	{
		TheCamera.walk(-g_CamSpeed);	
	}

	if (KEYDOWN(buffer, DIK_RIGHT))
	{
		TheCamera.strafe(g_CamSpeed);		
	}


	if (KEYDOWN(buffer, DIK_LEFT))
	{
		TheCamera.strafe(-g_CamSpeed);	
	}

	if (KEYDOWN(buffer, DIK_RSHIFT))
	{
		TheCamera.fly(g_CamSpeed);	
	}

	if (KEYDOWN(buffer, DIK_RCONTROL))
	{
		TheCamera.fly(-g_CamSpeed);	
	}

	if (KEYDOWN(buffer, DIK_NUMPADPLUS))
	{
		if(g_CamSpeed < 4.0f)
			g_CamSpeed =+ g_CamSpeed * 1.05f;
	}

	if (KEYDOWN(buffer, DIK_NUMPADMINUS))
	{
		if(g_CamSpeed > 0.0f)
			g_CamSpeed =+ g_CamSpeed * 0.95f;
	}


	if (KEYDOWN(buffer, DIK_H))
	{
		

		switch(g_editorMode)
		{
			case 0:				// Viewing

				break;

			case 1:				// Curve Editor

				break;

			case 2:				// Bounding Editor
				
				// Work out a point that is just in front of the camera
				TheCamera.walk(10.0f);
				TheCamera.getPosition(&pos);
				TheCamera.walk(-10.0f);		// Put the camera back

				if(theBoxes[g_iCurEditBound].m_fBox[0][0] >= pos.x || 
				   theBoxes[g_iCurEditBound].m_fBox[1][0] >= pos.y || 
				   theBoxes[g_iCurEditBound].m_fBox[2][0] >= pos.z)
					 break;
					

				theBoxes[g_iCurEditBound].m_fBox[0][1] = pos.x;
				theBoxes[g_iCurEditBound].m_fBox[1][1] = pos.y;
				theBoxes[g_iCurEditBound].m_fBox[2][1] = pos.z;

				break;
		}
	}

	if (KEYDOWN(buffer, DIK_J))
	{
		switch(g_editorMode)
		{
			case 0:				// Viewing

				break;

			case 1:				// Curve Editor
				// Joining of curves

				theCurves.selectN(g_iCurEditCurve);
				
				if(g_bCurveAttach && theCurves.curCurve->isMain)
				{
					// Attach preselected split-curve to the currently selected main-curve
					g_pCurveAttachTo->pnext2 = theCurves.curCurve;
					theCurves.curCurve->pprev2 = g_pCurveAttachTo;
					g_bCurveAttach = false;	
					g_pCurveAttachTo = NULL;

				}
				
				if(theCurves.curCurve->isMain)
				{
					// This curve can not be attached to another
				}
				else
				{
					g_pCurveAttachTo = theCurves.curCurve;
					g_bCurveAttach = true;
				}

				break;

			case 2:				// Bounding Editor

				// Work out a point that is just in front of the camera
				TheCamera.walk(10.0f);
				TheCamera.getPosition(&pos);
				TheCamera.walk(-10.0f);		// Put the camera back

				if(theBoxes[g_iCurEditBound].m_fBox[0][1] <= pos.x || 
				   theBoxes[g_iCurEditBound].m_fBox[1][1] <= pos.y || 
				   theBoxes[g_iCurEditBound].m_fBox[2][1] <= pos.z)
					 break;

				theBoxes[g_iCurEditBound].m_fBox[0][0] = pos.x;
				theBoxes[g_iCurEditBound].m_fBox[1][0] = pos.y;
				theBoxes[g_iCurEditBound].m_fBox[2][0] = pos.z;

				break;
		}
	}

	if (KEYDOWN(buffer, DIK_SPACE))	
	{


		switch(g_editorMode)
		{
			case 0:				// Viewing

				break;

			case 1:				// Curve Editor
				
				// Select current curve
				theCurves.selectN(g_iCurEditCurve); 
				
				// Work out a point that is just in front of the camera
				TheCamera.walk(10.0f);
				TheCamera.getPosition(&pos);
				TheCamera.walk(-10.0f);		// Put the camera back

				

				// Move associated points to keep the set of curves smooth
				switch(g_iCurEditCP)
				{
					case 0:
						if(theCurves.curCurve->pprev != NULL)
						{
							
							theCurves.curCurve->pprev->bezier.ContP[3] = pos;
							theCurves.curCurve->pprev->bezier.ContP[2] += (pos - theCurves.curCurve->bezier.ContP[0]);

							theCurves.curCurve->bezier.ContP[1] += (pos - theCurves.curCurve->bezier.ContP[0]);
						}

						break;

					case 1:
						if(theCurves.curCurve->pprev != NULL)
						{
							theCurves.curCurve->pprev->bezier.ContP[2] = (2.0f * theCurves.curCurve->bezier.ContP[0]) - pos;
						}

						break;

					case 2:
						if(theCurves.curCurve->pnext != NULL)
						{
							theCurves.curCurve->pnext->bezier.ContP[1] = (2.0f * theCurves.curCurve->bezier.ContP[3]) - pos;
						}

						break;

					case 3:
						if(theCurves.curCurve->pnext != NULL)
						{
							
							theCurves.curCurve->pnext->bezier.ContP[0] = pos;
							theCurves.curCurve->pnext->bezier.ContP[1] += (pos - theCurves.curCurve->bezier.ContP[3]);

							theCurves.curCurve->bezier.ContP[2] += (pos - theCurves.curCurve->bezier.ContP[3]);
						}

						break;
				}

				theCurves.curCurve->bezier.ContP[g_iCurEditCP] = pos;

				break;

			case 2:				// Bounding Editor

				break;
		}
	}


	// One time keys (must not be processed more than once per key press)
	if(!g_bKeyDown)
	{ 
// !!!!!!!!!!!!!!!!!!    DON'T FORGET TO APPEND "ELSE" WHEN ADDING KEYS !!!!!!!!!!!!!!!!!!!!!!!!!!!




		// Load data from file
		if (KEYDOWN(buffer, DIK_F12))
		{

			bool bTemp;
			//ddCrv4pBezier3 bezTemp;
			

			//fstream ofile;
			//ofile.open(cFile, ios::in);


			//if (!ofile)
			if((fp = fopen(cFile,"rb")) == NULL)
			{
				// error
			}
			else
			{

				
				
				fread(&nLen, sizeof(int), 1, fp);				

				theCurves.head();
				for(n = 0; n < nLen;n++)
				{
					if(n!=0) theCurves.addTail();

					//iAns = fread(&theCurves.curCurve->bezier.ContP,sizeof(theCurves.curCurve->bezier.ContP),1,fp);
					for(int cp = 0; cp < 4; cp++)
						fread(&theCurves.curCurve->bezier.ContP[cp], sizeof(D3DXVECTOR3), 1, fp);

					
					//iAns = fread(&bTemp,sizeof(bTemp),1,fp);
				//	ofile.read( (char*) &bTemp,sizeof(bTemp));
			//		fread(&nLen, sizeof(int), 1, fp);
			//		theCurves.curCurve->isMain = bTemp;	
					
				}
			
/*
				//ofile.read( (char*) &g_iTotEditBox,sizeof(int));
				fread(&g_iTotEditBox, sizeof(int), 1, fp);
				for(int iN = 0; iN < g_iTotEditBox; iN++)
					for(int iX = 0; iX < 3; iX++)
						for(int iY = 0; iY < 2; iY++)
							fread(&theBoxes[iN].m_fBox[iX][iY], sizeof(float), 1, fp);

							//ofile.read( (char*) &theBoxes[iN].m_fBox[iX][iY],sizeof(float));

							
*/

				fclose(fp);
				//ofile.close();

				g_editorMode = 0;			
				g_ViewAllCurves = false;
				g_iCurEditCurve = 0;
				g_iCurEditCP = 0;
				g_bCurveAttach = false;
				g_iCurEditBound = 0;			
			}	
			
			g_bKeyDown = true;
		}


		// Save data to file
		if (KEYDOWN(buffer, DIK_F1))
		{
			
			
																					// Open file for saving
			MessageBox(NULL, "SAVE? Overwrite Warning!!!", "dd", MB_OK);				

			if((fp = fopen(cFile,"wb")) == NULL)
			{
				// error				
				MessageBox(NULL, "ERROR opening data file for write access", "dd", MB_OK);
			}
			else
			{
								
				nLen = theCurves.listLength;
				fwrite(&nLen,sizeof(int),1,fp);
				for(n = 0; n < nLen; n++)
				{
					theCurves.selectN(n);
					for(int cp = 0; cp < 4; cp++)
						iAns = fwrite(&theCurves.curCurve->bezier.ContP[cp],sizeof(D3DXVECTOR3),1,fp);				
				}
				

				
				/*
				iAns = fwrite(&g_iTotEditBox,sizeof(g_iTotEditBox),1,fp);
								
				for(int iN = 0; iN < g_iTotEditBox; iN++)
					for(int iX = 0; iX < 3; iX++)
						for(int iY = 0; iY < 2; iY++)
							iAns = fwrite(&theBoxes[iN].m_fBox[iX][iY],sizeof(float),1,fp); 

				*/

				fclose(fp);

				MessageBox(NULL, "Data File Saved.", "dd", MB_OK);
			}

			g_bKeyDown = true;
			
		}


		if (KEYDOWN(buffer, DIK_INSERT))			
		{		
			switch(g_editorMode)
			{
				case 0:				// Viewing

					break;

				case 1:				// Curve Editor

					// New Curve...

					theCurves.selectN(g_iCurEditCurve);
					pos2 = theCurves.curCurve->bezier.ContP[2];
					pos = theCurves.curCurve->bezier.ContP[3];

					theCurves.addTail();
					theCurves.curCurve->bezier.ContP[0] = pos;
					theCurves.curCurve->bezier.ContP[1] = (2.0f * pos) - pos2;
					theCurves.curCurve->bezier.ContP[2] = (2.0f * pos) - pos2;
					theCurves.curCurve->bezier.ContP[3] = (2.0f * pos) - pos2;


					// If the current user selected curve is a split curve,
					//  then add yet another split curve,
					//  else process as adding to the main curve
					if(!theCurves.curCurve->isMain)
					{
						theCurves.selectN(g_iCurEditCurve);
						theCurves.ptail->isMain = false;
						theCurves.ptail->pprev2 = theCurves.curCurve;
						theCurves.curCurve->pnext2 = theCurves.ptail;
					}
					else
					{

						// If the current user selected curve is the tail of the main curvepath,
						//  then just add as normal,
						//  else add a splitting curve.
						bTemp = true;			// Stays true if the user selected curve is the tail
						for(n = theCurves.listLength - 2; n > g_iCurEditCurve; n--)
						{
							theCurves.selectN(n);
							if(theCurves.curCurve->isMain)
								bTemp = false;
							
						}
						
						
						// Not the tail; so add a splitting curve
						theCurves.selectN(g_iCurEditCurve);
						if(!bTemp)
						{							
							theCurves.ptail->isMain = false;
							theCurves.ptail->pprev2 = theCurves.curCurve;
							theCurves.curCurve->pnext2 = theCurves.ptail;
							
						}
					}

					g_iCurEditCurve = (theCurves.listLength - 1);

					g_iCurEditCP = 2;

					

					break;

				case 2:				// Box Editor
					if(g_iTotEditBox < MAX_BOUNDING_BOXES)
					{						
						
						g_iTotEditBox++;
						
						g_iCurEditBound = (g_iTotEditBox - 1);												

						TheCamera.getPosition(&pos);

						theBoxes[g_iCurEditBound].m_fBox[0][0] = pos.x;
						theBoxes[g_iCurEditBound].m_fBox[1][0] = pos.y;
						theBoxes[g_iCurEditBound].m_fBox[2][0] = pos.z;

						theBoxes[g_iCurEditBound].m_fBox[0][1] = pos.x + 10.0f;
						theBoxes[g_iCurEditBound].m_fBox[1][1] = pos.y + 10.0f;
						theBoxes[g_iCurEditBound].m_fBox[2][1] = pos.z + 10.0f;

					}
					break;
			}

			g_bKeyDown = true;
		}

		// Page Up (Select next object in list)
		if (KEYDOWN(buffer, DIK_NEXT))	
		{
			switch(g_editorMode)
			{
				case 0:				// Viewing

					break;

				case 1:				// Curve Editor
					g_iCurEditCurve++;
					if(g_iCurEditCurve >= theCurves.listLength)
						g_iCurEditCurve = 0;					

					break;

				case 2:				// Box Editor
					g_iCurEditBound++;
					if(g_iCurEditBound >= g_iTotEditBox)
						g_iCurEditBound = 0;

					break;
			}

			g_bKeyDown = true;
		}

		// Page Down
		if (KEYDOWN(buffer, DIK_PRIOR))	
		{
			switch(g_editorMode)
			{
				case 0:				// Viewing

					break;

				case 1:				// Curve Editor
					g_iCurEditCurve--;
					if(g_iCurEditCurve < 0)
						g_iCurEditCurve = theCurves.listLength -1;					

					break;

				case 2:				// Box Editor
					g_iCurEditBound--;
					if(g_iCurEditBound < 0)
						g_iCurEditBound = g_iTotEditBox-1;

					break;
			}

			g_bKeyDown = true;
		}
		
			

		// Next curve CP
		if (KEYDOWN(buffer, DIK_P))	
		{
			g_iCurEditCP++;

			if(g_iCurEditCP > 3)
				g_iCurEditCP = 0;

			g_bKeyDown = true;
		}

		// Previous curve CP
		if (KEYDOWN(buffer, DIK_O))	
		{
			g_iCurEditCP--;

			if(g_iCurEditCP <0)
				g_iCurEditCP = 0;

			g_bKeyDown = true;
		}

		if (KEYDOWN(buffer, DIK_M))	
		{
			g_editorMode++;

			if(g_editorMode > 2)
				g_editorMode = 0;

			g_bKeyDown = true;
		}		



		
	}
	else
	{
		if(  !KEYDOWN(buffer, DIK_P) 
	      && !KEYDOWN(buffer, DIK_O) 
		  && !KEYDOWN(buffer, DIK_INSERT) 
		  && !KEYDOWN(buffer, DIK_M)  
		  && !KEYDOWN(buffer, DIK_PRIOR)  
		  && !KEYDOWN(buffer, DIK_NEXT)  
		  && !KEYDOWN(buffer, DIK_F12)
		  && !KEYDOWN(buffer, DIK_F1)
		  )
			g_bKeyDown = false;
	}


	

}



//-----------------------------------------------------------------------------
// Release (delete) all the resources used by this program.
// Only release things if they are valid (i.e. have a valid pointer).
// If not, the program will crash at this point.

void CleanUp()
{
	CleanUpDirectInput(); 

    

	if (BoxMesh != NULL)		 BoxMesh -> Release();

	if (SphereMesh != NULL)		 SphereMesh -> Release();

    if (g_pd3dDevice != NULL)	 g_pd3dDevice -> Release();

    if (g_pD3D != NULL)			 g_pD3D -> Release();

}



//-----------------------------------------------------------------------------

// Set up the scene geometry.

// Define a cube, with associated vertex normals.



HRESULT SetupGeometry()

{

	HRESULT hr1 = D3DXCreateBox(g_pd3dDevice, 60.0f, 5.0f, 60.0f, &BoxMesh, NULL);

	HRESULT hr2 = D3DXCreateSphere(g_pd3dDevice, 5.0f, 24, 24, &SphereMesh, NULL);

	hr2 = ArrowMesh.LoadMesh(g_pd3dDevice, "d12.X", "");
	
	hr2 = g_CityMesh.LoadMesh(g_pd3dDevice, "the_city.x", "city\\");
	

	return (hr1 | hr2);

}



//-----------------------------------------------------------------------------
// Set up the view - the view and projection matrices.

void SetupViewMatrices()
{

	// Set up the view matrix.
	D3DXMATRIX V;

	// Look from the side?
	switch(g_CamLook)
	{
		case 1:
			TheCamera.walk(10.0f);
			TheCamera.yaw(1.57f);
			TheCamera.walk(-10.0f);

			break;

	}

	TheCamera.getViewMatrix(&V);
	g_pd3dDevice->SetTransform(D3DTS_VIEW, &V); 


	// Put camera back
	switch(g_CamLook)
	{
		case 1:
			TheCamera.walk(10.0f);
			TheCamera.yaw(-1.57f);
			TheCamera.walk(-10.0f);

			break;

	}

	D3DXMATRIX matProj;
    D3DXMatrixPerspectiveFovLH(&matProj, D3DX_PI/4, 1.0f, 1.0f, 700.0f);
    g_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);
}


//------------------------------------------------------------------------------
void SetupLights()
{
	// Define a light - possesses only a diffuse colour.

    D3DLIGHT9 Light1;

    ZeroMemory(&Light1, sizeof(D3DLIGHT9));

    Light1.Type = D3DLIGHT_DIRECTIONAL;

	Light1.Diffuse.r = 1.0f;
	Light1.Diffuse.g = 1.0f;
	Light1.Diffuse.b = 1.0f;

	Light1.Direction.x = 0.3f;
	Light1.Direction.y = -1.0f;
	Light1.Direction.z = 0.7f;

	// Select and enable the light.

    g_pd3dDevice -> SetLight(0, &Light1);
    g_pd3dDevice -> LightEnable(0, TRUE);



	D3DLIGHT9 Light2;

    ZeroMemory(&Light2, sizeof(D3DLIGHT9));

    Light2.Type = D3DLIGHT_DIRECTIONAL;

	Light2.Diffuse.r = 1.0f;
	Light2.Diffuse.g = 0.95f;
	Light2.Diffuse.b = 0.95f;

	Light2.Direction.x = -0.4f;
	Light2.Direction.y = -1.0f;
	Light2.Direction.z = -0.6f;

	// Select and enable the light.

    g_pd3dDevice -> SetLight(1, &Light2);
    g_pd3dDevice -> LightEnable(1, TRUE);


	// Ambient lighting
	g_pd3dDevice -> SetRenderState( D3DRS_AMBIENT, 0x00AAAAAA);

}


void RenderCurve(int iCrv, int iCurWorking)
{
	D3DXVECTOR3 vLast;
	D3DXVECTOR3 vNext;
	DWORD dCol;


	if(iCurWorking == 1)
		dCol =  D3DCOLOR_XRGB( 255,   255,   255);
	else
		 dCol = D3DCOLOR_XRGB( 128,   128,   128);

	theCurves.selectN(iCrv);


	vLast = theCurves.curCurve->bezier.GetPoint(0.0f);

	for(float n = 0.0f; n < 1.0f; n+=0.033f)
	{
		//g_iCurEditCP
		vNext = theCurves.curCurve->bezier.GetPoint(n);

		lineTest.SetPoint(0, vLast.x,  vLast.y,  vLast.z,  dCol);
		lineTest.SetPoint(1, vNext.x,  vNext.y,  vNext.z,  dCol);
		lineTest.Render();

		vLast = vNext;
	}

	vLast = theCurves.curCurve->bezier.GetPoint(1.0f);
	lineTest.SetPoint(0, vLast.x,  vLast.y,  vLast.z,  dCol);
	lineTest.Render();
	

}

void RenderBox(int iN, int iGrayed)
{
	int n;
	DWORD dCol;

	if(iGrayed == -1)
		dCol = D3DCOLOR_XRGB( 255, 255, 0);
	else
		dCol = D3DCOLOR_XRGB( 90, 90, 90);


	for(int b = 0; b < 2; b++)
	{
		for(n = 0; n < 2; n++)
		{
			
			
	
			lineTest.SetPoint(0, theBoxes[iN].m_fBox[0][0],  theBoxes[iN].m_fBox[1][n],  theBoxes[iN].m_fBox[2][b], dCol);
			lineTest.SetPoint(1, theBoxes[iN].m_fBox[0][1],  theBoxes[iN].m_fBox[1][n],  theBoxes[iN].m_fBox[2][b], dCol);
			lineTest.Render();

			lineTest.SetPoint(0, theBoxes[iN].m_fBox[0][n],  theBoxes[iN].m_fBox[1][0],  theBoxes[iN].m_fBox[2][b], dCol);
			lineTest.SetPoint(1, theBoxes[iN].m_fBox[0][n],  theBoxes[iN].m_fBox[1][1],  theBoxes[iN].m_fBox[2][b], dCol);
			lineTest.Render();

			lineTest.SetPoint(0, theBoxes[iN].m_fBox[0][n],  theBoxes[iN].m_fBox[1][b],  theBoxes[iN].m_fBox[2][0], dCol);
			lineTest.SetPoint(1, theBoxes[iN].m_fBox[0][n],  theBoxes[iN].m_fBox[1][b],  theBoxes[iN].m_fBox[2][1], dCol);
			lineTest.Render();


		}
	}

	// Show upper and lower corners
	if(iGrayed == -1)
	{
		lineTest.SetPoint(0, theBoxes[iN].m_fBox[0][0],  theBoxes[iN].m_fBox[1][0],  theBoxes[iN].m_fBox[2][0], D3DCOLOR_XRGB( 255, 255, 0));
		lineTest.SetPoint(1, theBoxes[iN].m_fBox[0][0]-5.0f,  theBoxes[iN].m_fBox[1][0]-5.0f,  theBoxes[iN].m_fBox[2][0]-5.0f, D3DCOLOR_XRGB( 20, 255, 0));
		lineTest.Render();

		lineTest.SetPoint(0, theBoxes[iN].m_fBox[0][1],  theBoxes[iN].m_fBox[1][1],  theBoxes[iN].m_fBox[2][1], D3DCOLOR_XRGB( 255, 255, 0));
		lineTest.SetPoint(1, theBoxes[iN].m_fBox[0][1]+5.0f,  theBoxes[iN].m_fBox[1][1]+5.0f,  theBoxes[iN].m_fBox[2][1]+5.0f, D3DCOLOR_XRGB( 255, 20, 0));
		lineTest.Render();
	}

}

//-----------------------------------------------------------------------------
// Render the scene.
void Render()
{

	D3DXVECTOR3 vTemp;
	D3DXVECTOR3 vTemp2;
	D3DXMATRIX RotMat;
	D3DXMATRIX ScaleMat;
	D3DXMATRIX OutMat;

    // Clear the backbuffer to a blue colour, also clear the Z buffer at the same time.

    g_pd3dDevice -> Clear(0, NULL, D3DCLEAR_TARGET | D3DCLEAR_ZBUFFER, D3DCOLOR_XRGB(50, 0, 150), 1.0f, 0);



    // Begin the scene

    if (SUCCEEDED(g_pd3dDevice -> BeginScene()))

    {

		ZeroMemory(&Mtl, sizeof(D3DMATERIAL9));


		// Define a material for the ball.

		Mtl.Diffuse.r = 1.0f;	// White ball.
		Mtl.Diffuse.g = 1.0f;
		Mtl.Diffuse.b = 1.0f;

	    g_pd3dDevice -> SetMaterial(&Mtl);


		D3DXMatrixTranslation(&TranslateMat, ddBall.m_x , ddBall.m_y, ddBall.m_z);

		if(theCurves.listLength > 1)
		{
			if(g_time  > 1.0f - 0.1f)
			{
				
				
				if(g_iCurEditCurve != theCurves.listLength-1)
					vTemp2 = theCurves.curCurve->pnext->bezier.GetPoint( ( g_time + 0.1f) - 1.0f);
				else
				{
					theCurves.selectN(0);
					vTemp2 = theCurves.phead->bezier.GetPoint(( g_time + 0.1f) - 1.0f);
					theCurves.selectN(g_iCurEditCurve);
				}				
			}
			else
			{
				vTemp2 = theCurves.curCurve->bezier.GetPoint(g_time + 0.1f);
			}

			if(g_time > 1.0f - 0.05f )
			{
				if(g_iCurEditCurve != theCurves.listLength-1)
					vTemp = theCurves.curCurve->pnext->bezier.GetPoint( (g_time + 0.05f) - 1.0f);
				else
				{
					theCurves.selectN(0);
					vTemp = theCurves.phead->bezier.GetPoint( (g_time + 0.05f) - 1.0f);
					theCurves.selectN(g_iCurEditCurve);
				}				
			}
			else
			{
				vTemp = theCurves.curCurve->bezier.GetPoint(g_time + 0.05f);			
			}

			// ...We have 3 points on the curve list


			// Angle of Dragons y axis (yaw) rotation..
			double fX = (double)vTemp.x - ddBall.m_x;
			double fY;
			double fZ = (double)vTemp.z - ddBall.m_z;
			double fAng;
			if(fX>=0)
				fAng = (atan(-(fZ/fX)) + 3.14159);
			else
				fAng = -atan((fZ/fX));
			D3DXMatrixRotationY(&RotMat,((float)fAng) + 1.57f);		
			D3DXMatrixMultiply(&OutMat, &RotMat, &TranslateMat);


			// Angle of x (pitch) rotation...
			fX = fabs(vTemp.x - ddBall.m_x);
			fY = (vTemp.y - ddBall.m_y);
			fZ = fabs(vTemp.z - ddBall.m_z);
			//if(fY>=0)
				fAng = atan((fY/(fX+fZ)));
			//else
			//	fAng = atan((fY/(fX+fZ)));
			
			D3DXMatrixRotationX(&RotMat,(float)fAng); // + 1.57f);		
			D3DXMatrixMultiply(&OutMat, &RotMat, &OutMat);

			
			// Angle of z axis (roll) rotation...

			fX = vTemp.x - ddBall.m_x;
			fZ = vTemp.z - ddBall.m_z;
			fAng = atan((fZ/fX));

			fX = vTemp2.x - ddBall.m_x;
			fZ = vTemp2.z - ddBall.m_z;
			double fAng2 = atan((fZ/fX));

			fAng = fAng - fAng2;

			D3DXMatrixRotationZ(&RotMat,((float)fAng) * 10.0f);	// * Speed (greater speed = greater roll)
			D3DXMatrixMultiply(&OutMat, &RotMat, &OutMat);





			// Adjust dragon size
			D3DXMatrixScaling( &ScaleMat,0.03f,0.03f,0.03f);
			D3DXMatrixMultiply(&OutMat, &ScaleMat, &OutMat);

			// Move forward to give better flying effect
			D3DXMatrixTranslation(&TranslateMat, 0.0f, 0.0f, 3.0f);
			D3DXMatrixMultiply(&OutMat, &TranslateMat, &OutMat);


			g_pd3dDevice -> SetTransform(D3DTS_WORLD, &OutMat);

			ArrowMesh.Render(0);
		}
		

		// Define a material for the floor.

		Mtl.Diffuse.r = 0.5f;	// Green Floor.

		Mtl.Diffuse.g = 1.0f;

		Mtl.Diffuse.b = 0.2f;

	    g_pd3dDevice -> SetMaterial(&Mtl);
		
		int n;

			for(n = 0; n < 5; n++) 
				g_TheDragons[n].Render();
			
		D3DXMatrixTranslation(&TranslateMat, -7.0f, -10.0f, 10.0f);

		g_pd3dDevice -> SetTransform(D3DTS_WORLD, &TranslateMat);

		BoxMesh -> DrawSubset(0);


		g_CityMesh.Render(g_pd3dDevice);

		for( n = 0; n < 5; n++)		
			g_TheDragons[n].Update();
		

		// Text
		char str[20];
		int sig = 4;

		// Convert the floating points to strings in order to render them...
		//gcvt((double)g_RotateAngleX, sig, str);

		g_Arial_10_Bold_Font -> DrawText(14, 16, D3DCOLOR_ARGB(128, 0, 0, 0), _T("Bounding and Curve Editor by Daniel Downes"));
		g_Arial_10_Bold_Font -> DrawText(10, 10, D3DCOLOR_ARGB(255, 255, 255, 255), _T("Bounding and Curve Editor by Daniel Downes"));

		

		switch(g_editorMode)
		{
			case 0:				// Viewing

				// Show all curve and bounds

				// Curve
				for(n = 0; n < theCurves.listLength; n++)
				{
					RenderCurve(n,0);
				}

				// Boxes
				for(n = 0; n < g_iTotEditBox; n++)
				{
					RenderBox(n,-1);
				}



				break;

			case 1:				// Curve Editor
				g_Arial_10_Bold_Font -> DrawText(40, 40, D3DCOLOR_ARGB(255, 255, 255, 255), _T("MODE: Curve Editing"));

				// Curve number
				g_Arial_10_Bold_Font -> DrawText(40, 60, D3DCOLOR_ARGB(255, 255, 255, 255), _T("Curve:"));
				gcvt((double)g_iCurEditCurve, sig, str);
				g_Arial_10_Bold_Font -> DrawText(90, 60, D3DCOLOR_ARGB(255, 255, 255, 255), _T(str));
				// CP number
				g_Arial_10_Bold_Font -> DrawText(40, 80, D3DCOLOR_ARGB(255, 255, 255, 255), _T("Control Point:"));
				gcvt((double)g_iCurEditCP, sig, str);
				g_Arial_10_Bold_Font -> DrawText(150, 80, D3DCOLOR_ARGB(255, 255, 255, 255), _T(str));

				
				// Render CP's for current curve
				theCurves.selectN(g_iCurEditCurve);

				for(n = 0; n < 4; n++)
				{
					vTemp = theCurves.curCurve->bezier.ContP[n];

					lineTest.SetPoint(0, vTemp.x-5.0f,  vTemp.y,  vTemp.z,  D3DCOLOR_XRGB( 50*n, 50*n, 255));
					lineTest.SetPoint(1, vTemp.x+5.0f,  vTemp.y,  vTemp.z,  D3DCOLOR_XRGB( 50*n, 50*n, 255));
					lineTest.Render();		

					lineTest.SetPoint(0, vTemp.x,  vTemp.y-5.0f,  vTemp.z,  D3DCOLOR_XRGB( 50*n, 50*n, 255));
					lineTest.SetPoint(1, vTemp.x,  vTemp.y+5.0f,  vTemp.z,  D3DCOLOR_XRGB( 50*n, 50*n, 255));
					lineTest.Render();		

					lineTest.SetPoint(0, vTemp.x,  vTemp.y,  vTemp.z-5.0f,  D3DCOLOR_XRGB( 50*n, 50*n, 255));
					lineTest.SetPoint(1, vTemp.x,  vTemp.y,  vTemp.z+5.0f,  D3DCOLOR_XRGB( 50*n, 50*n, 255));
					lineTest.Render();		
				}

				// Render all curves, highlighting the current working curve
				for(n = 0; n < theCurves.listLength; n++)
				{
					if(n == g_iCurEditCurve)
						RenderCurve(n,1);
					else
						RenderCurve(n,0);
				}
				

				break;

			case 2:				// Bounding Box Editor
				g_Arial_10_Bold_Font -> DrawText(40, 40, D3DCOLOR_ARGB(255, 255, 255, 255), _T("MODE: Bounding Box Editing"));
				// Curve number
				g_Arial_10_Bold_Font -> DrawText(40, 60, D3DCOLOR_ARGB(255, 255, 255, 255), _T("Box:"));
				gcvt((double)g_iCurEditBound, sig, str);
				g_Arial_10_Bold_Font -> DrawText(90, 60, D3DCOLOR_ARGB(255, 255, 255, 255), _T(str));

				RenderBox(g_iCurEditBound,-1);
				
				
				// The other Boxes
				for(n = 0; n < g_iTotEditBox; n++)
				{
					if(n!=g_iCurEditBound)
						RenderBox(n,1);
				}

				break;

			case 3:				// Bounding Cylinder Editor
				g_Arial_10_Bold_Font -> DrawText(40, 40, D3DCOLOR_ARGB(255, 255, 255, 255), _T("MODE: Bounding Cylinder Editing"));
				g_Arial_10_Bold_Font -> DrawText(40, 60, D3DCOLOR_ARGB(255, 255, 255, 255), _T("Cylinder:"));
				//gcvt((double)g_iCurEditCurve, sig, str);
				g_Arial_10_Bold_Font -> DrawText(110, 60, D3DCOLOR_ARGB(255, 255, 255, 255), _T(str));

				break;

		}

		D3DXMatrixTranslation(&TranslateMat, 0.0f, 0.0f, 0.0f);
		g_pd3dDevice -> SetTransform(D3DTS_WORLD, &TranslateMat);


		// Test collision
		D3DXVECTOR3 pos;
		TheCamera.getPosition(&pos);
		boundCam.Translate(pos.x,pos.y,pos.z);
		if( g_TheCity.CheckHit(&boundCam) == true ) 
			g_Arial_10_Bold_Font -> DrawText(10, 70, D3DCOLOR_ARGB(255, 255, 255, 255), _T("Collision detected!"));
		boundCam.Translate( -pos.x, -pos.y, -pos.z );

        // End the scene.
        g_pd3dDevice -> EndScene();
    }



    // Present the backbuffer to the display.

    g_pd3dDevice -> Present(NULL, NULL, NULL, NULL);

}



//-----------------------------------------------------------------------------

// The window's message handling function.



LRESULT WINAPI MsgProc(HWND hWnd, UINT msg, WPARAM wParam, LPARAM lParam)

{

    switch (msg)

    {

        case WM_DESTROY:

		{

            PostQuitMessage(0);

            return 0;

		}

    }



    return DefWindowProc(hWnd, msg, wParam, lParam);

}



//-----------------------------------------------------------------------------

// WinMain() - The application's entry point.

// This sort of procedure is mostly standard, and could be used in most

// DirectX applications.



int WINAPI WinMain( HINSTANCE hInst, HINSTANCE, LPSTR, int)

{

	D3DXVECTOR3 v3temp;

    // Register the window class

    WNDCLASSEX wc = {sizeof(WNDCLASSEX), CS_CLASSDC, MsgProc, 0L, 0L,
                     GetModuleHandle(NULL), NULL, NULL, NULL, NULL,
                     "Meshes", NULL};

    RegisterClassEx(&wc);


    // Create the application's window
    HWND hWnd = CreateWindow("Meshes", "Curve and Bound Editor v1",
                             WS_OVERLAPPEDWINDOW,
							 100, 100, 800, 800,
                             GetDesktopWindow(), NULL, wc.hInstance, NULL);


    // Initialize Direct3D
    if (SUCCEEDED(SetupD3D(hWnd)))
    {
        // Create the scene geometry
        if (SUCCEEDED(SetupGeometry()))
        {
			if (SUCCEEDED(SetupDirectInput(hInst, hWnd)))
			{
				// Show the window
				ShowWindow(hWnd, SW_SHOWDEFAULT);
				UpdateWindow(hWnd);


				// Set up the light.
				SetupLights();

				// Define the viewpoint.
				SetupViewMatrices();

				// Enter the message loop
				MSG msg;
				ZeroMemory(&msg, sizeof(msg));

				while (msg.message != WM_QUIT)
				{
					if (PeekMessage(&msg, NULL, 0U, 0U, PM_REMOVE))
					{
						TranslateMessage(&msg);
						DispatchMessage(&msg);
					}
					else
					{

						SetupViewMatrices();

						Render();						

						ProcessMouseInput();

						ProcessKeyboardInput();

						g_time += 0.003f;
						if(g_time > 1.0f)
						{
							g_time = 0.00f;
							if(g_editorMode == 0)
							{								
								//theCurves.selectN(g_iCurEditCurve);
								if( g_iCurEditCurve != theCurves.listLength -1 )
									g_iCurEditCurve++;
								else
									g_iCurEditCurve = 0;
							}
						}
						
						
						D3DXVECTOR3 pos;
						TheCamera.getPosition(&pos);
						//////////////
						//
						boundCam.Translate(pos.x,pos.y,pos.z);	//Player boundary
						for(int n = 0; n < 5; n++)
						{							
							g_TheDragons[n].CheckIfDie(&boundCam);
						}
						boundCam.Translate(-pos.x,-pos.y,-pos.z);
						//
						//////////////

						theCurves.selectN(g_iCurEditCurve);
						v3temp = theCurves.curCurve->bezier.GetPoint(g_time);

						ddBall.m_x = v3temp.x;
						ddBall.m_y = v3temp.y;
						ddBall.m_z = v3temp.z;



						//ddBall.Update(g_time);




					}
				}
			}
        }
    }

	CleanUp();
	UnregisterClass("Meshes", wc.hInstance);

    return 0;
}
