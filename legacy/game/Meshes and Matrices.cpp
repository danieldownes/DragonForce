#define STRICT
#define DIRECTINPUT_VERSION 0x0800

//-----------------------------------------------------------------------------
// Include these files...
#include <Windows.h>	// Windows library (for window functions, menus, dialog boxes, etc)
#include <d3d9.h>		// Direct 3D library (for all Direct 3D funtions)
#include <d3dx9.h>		// Direct 3D library (for all Direct 3D funtions)
#include <dinput.h>		// Direct Input library (for Direct Input functions)
#include <stdlib.h>		// Maths conversion routines (floating point to string)
#include "D3DFont.h"	// The Direct3D font utility library
//----------------------------------------------------------<sound>
#include "Camera.h"	    //  A Coimer object for pilot views and external views
#include "Mesh.h"	    //  A Mesh object for spacecraft etc.
#include "SoundDX9.h"	//  A Sound object for the background and effects
//==============================================================================
#include <stdio.h>

#include <iostream.h>		// ddEDIT added this include
#include <fstream.h>		// ddEDIT added this include

#include <String.h> 

#include <math.h>
#include "DXUtil.h"

#include "D3DFile.h"
#include "D3DFont.h"
#include "D3DUtil.h"


Camera PilotCam; // build the camera object
Camera Engine; // build the camera object


int g_icameraMode = 1;        // cockpit view
int m_CameraExPosition = 1;  // external view position
bool m_bS_keyDown = false;      // cycle camer view 
bool m_bReturn_keyDown = false; //  cycle game state
bool m_bQuit = false;
//=============================================================< MACROS >
#define SafeRelease(pInterface) if(pInterface != NULL) {pInterface->Release(); pInterface=NULL;}
#define SafeDelete(pObject) if(pObject != NULL) {delete pObject; pObject=NULL;}
//===============================================================<MACROS>

enum GameStateID { // Game State 
  LOGO_STATE, 
  GAME_TITLE_STATE, 
  GAME_MENU_STATE,
  GAME_ENTER_STATE,
  GAME_ENTER_HYPERSPACE,
  GAME_ASTROID_STATE  ,
  GAME_PLAY_STATE,
  
  GAME_WIN_STATE,
  GAME_LOST_STATE,

  GAME_EXIT_STATE,
  HIGHSCORE_STATE,
  NEWHIGHSCORE_STATE
};

enum AnimationID { // Animation Squnesce
  FLIGHT_FROM_SPACESTATION, 
  FLIGHT_IN_HYPERSPACE,
  FLIGHT_FROM_HYPERSPACE,
  FLIGHT_RETURN_TO_SPACESTATION  
};

//-----------------------------------------------------------------------------
//inline DWORD FtoDW( FLOAT f ) { return *((DWORD*)&f); }  // FOG INFORMATION

GameStateID m_nextState; // holds the game state 

//-----------------------------------------------------------------------------
// Global variables...
LPDIRECT3D9             g_pD3D              = NULL; // Used to create the D3DDevice
LPDIRECT3DDEVICE9       m_pd3dDevice        = NULL; // The rendering device
LPDIRECTINPUT8			g_lpDI				= NULL; // Pointer to the Direct Input object
LPDIRECTINPUTDEVICE8	g_pDIKeyboardDevice	= NULL; // The Direct Input device - Keyboard.


//=====================================================<ShowPages Textures>
LPDIRECT3DTEXTURE9	m_pLogo                 = NULL;    // LOGO 
LPDIRECT3DTEXTURE9  m_pGame_Title           = NULL;     // Title Page 
LPDIRECT3DTEXTURE9  m_pGame_WIN             = NULL;     // Win Game image
LPDIRECT3DTEXTURE9  m_pGame_LOSE            = NULL;     // Lose Game image


//=====================================================< COCKPIT variables >
LPDIRECT3DVERTEXBUFFER9 g_pVertexBuffer     = NULL; // Buffer to hold vertices for the rectangle
LPDIRECT3DTEXTURE9		g_pCockpit_Forward	= NULL; // The texture.

bool m_nav_comp_JTH = true;  // signal jump to hyperspace
int  m_computerMSG  = 1;     // navigational computer messages


bool m_controlLock = true;   // lock the controls for the animation sequence 







struct CUSTOMVERTEX_CPIT
{
    D3DXVECTOR3 position;	// Position
	FLOAT u, v;				// Texture co-ordinates.
};
// The structure of a vertex in our vertex buffer...
#define D3DFVF_CUSTOMVERTEX_CPIT (D3DFVF_XYZ | D3DFVF_TEX1)
//=====================================================< COCKPIT variables >

float m_fTime = 0.0f;

float g_RotateAngleX = 0.0f, g_RotateAngleY = 0.0f, g_RotateAngleZ = 0.0f;
float g_RotateSpeedX = 0.0f, g_RotateSpeedY = 0.0f, g_RotateSpeedZ = 0.0f;
float g_ScaleX		 = 0.1f, g_ScaleY		= 0.1f, g_ScaleZ	   = 0.1f;

	

float g_RotateAngleX2 = 0.0f, g_RotateAngleY2 = 0.0f, g_RotateAngleZ2 = 0.0f;
float g_RotateSpeedX2 = 0.0f, g_RotateSpeedY2 = 0.0f, g_RotateSpeedZ2 = 0.0f;


CD3DFont *g_Arial_10_Bold_Font;   // The font for instruction text.
CD3DFont *g_Arial_20_Bold_Font;
CD3DFont *g_Arial_50_Bold_Font;


//========================< Background Sound  and Sound Effects >
CSoundDX9 m_soundObject(NULL,NULL);
boolean m_bLandingGear         = false;
boolean m_bEnginePowerSwitch   = false;
boolean m_bEngineStart         = true;   // engine ready for start up
boolean m_bEngineOn            = false;  // controlled by m_bEnginePowerSwitch
boolean m_bNext_keyDown        = false;  // key transit game state 
boolean m_bFire                = false;
boolean m_bSampleSCState       = true;  // use to sample the player ( spacecraft position )

int m = 0;


// ddEDIT added extra includes
#include "ddPhysics.h"
#include "ddCurves.h"

CMesh g_CityMesh;
#include "city\ddTheCity.h"
ddTheCity g_TheCity;

#include "spacecraft\cPlayer.h"
cPlayer g_ThePlayer;

CMesh g_DragonMesh;
int m_TotDragon = 4;
#include "dragon\ddDragon.h"
ddDragon g_TheDragons[4];

///////////////////////////////



//-----------------------------------------------------------------------------
// Function prototypes.
void WINAPI CleanupDirectInput();

//-----------------------------------------------------------------------------
// Create a global mesh objects array
CMesh m_pSkyBox, m_Missile, m_Engine1,m_Engine2, g_MeshSC15, g_MeshSCPatrol, g_MeshHyperSpace,
      g_SupplyRepair, g_MeshStationV,g_MeshAlienCity;

//-----------------------------------------------------------------------------
// Initialise Direct 3D.
// Requires a handle to the window in which the graphics will be drawn.
HRESULT SetupD3D(HWND hWnd)
{
    // Create the D3D object.
    if (NULL == (g_pD3D = Direct3DCreate9(D3D_SDK_VERSION)))
        return E_FAIL;
    // Set up the structure used to create the D3DDevice
    D3DPRESENT_PARAMETERS d3dpp;
    ZeroMemory(&d3dpp, sizeof(d3dpp));
    d3dpp.Windowed               = true;
    d3dpp.SwapEffect             = D3DSWAPEFFECT_DISCARD;
    d3dpp.BackBufferFormat       = D3DFMT_UNKNOWN;
    d3dpp.EnableAutoDepthStencil = TRUE;
    d3dpp.AutoDepthStencilFormat = D3DFMT_D16;
    // Create the D3DDevice
    if (FAILED(g_pD3D -> CreateDevice(D3DADAPTER_DEFAULT, D3DDEVTYPE_HAL, hWnd,
                                    D3DCREATE_HARDWARE_VERTEXPROCESSING,
                                    &d3dpp, &m_pd3dDevice)))
    {
        return E_FAIL;
    }
	// Enable the Z buffer, since we're dealing with 3D geometry.
	m_pd3dDevice -> SetRenderState(D3DRS_ZENABLE, D3DZB_TRUE);
    return S_OK;
}
VOID CleanUp()
{
	//-------------------------------------------------------------------
	// Release (delete) all the resources used by this program.
	// Only release things if they are valid (i.e. have a valid pointer).
	// If not, the program will crash at this point.
    // Delete the cockpit textures.
	//-------------------------------------------------------------------
     CleanupDirectInput();

     //---------------------------------------------------- SPACE REFERENCE POINTS 
 	if (g_Arial_10_Bold_Font != NULL) delete g_Arial_10_Bold_Font;
	if (g_Arial_20_Bold_Font != NULL) delete g_Arial_20_Bold_Font;
	if (g_Arial_50_Bold_Font != NULL) delete g_Arial_50_Bold_Font;

    //------------------------------------------------< delete cockpit >.
	if (g_pCockpit_Forward != NULL) g_pCockpit_Forward -> Release();
    if (g_pVertexBuffer != NULL) g_pVertexBuffer -> Release();
	//------------------------------------
    
 
	// Release the other resources...
    if (m_pd3dDevice != NULL)	 m_pd3dDevice -> Release();
    if (g_pD3D != NULL)			 g_pD3D -> Release();

	
   //DELETED objects 
//     SAFE_RELEASE( m_pParticleTexture );
}



//-----------------------------------------------------------------------------
// Set up the scene geometry.
// Define a cube, with associated vertex normals.

HRESULT SetupGeometryCockpit()
{
	// Calculate the number of vertices required, and the size of the buffer to hold them.
	int Vertices = 2 * 3;	// Six vertices for each side, six sides.
	int BufferSize = Vertices * sizeof(CUSTOMVERTEX_CPIT);

	// Create the vertex buffer.
	if (FAILED(m_pd3dDevice -> CreateVertexBuffer(BufferSize, 0, D3DFVF_CUSTOMVERTEX_CPIT, D3DPOOL_DEFAULT, &g_pVertexBuffer, NULL)))
	{
		return E_FAIL; // if the vertex buffer could not be created.
	}

	// Fill the buffer with appropriate vertices to describe the cube...

	// Create a pointer to the first vertex in the buffer.
	CUSTOMVERTEX_CPIT *pVertices;
    if (FAILED(g_pVertexBuffer -> Lock(0, 0, (void**)&pVertices, 0)))
    {
		return E_FAIL;  // if the pointer to the vertex buffer could not be established.
	}

	// Fill the vertex buffers with data...
    float d = 9.0f;         // dimension the 
    float left  = -(d/2) - 0.75f;    // the left side 
    float right = +(d/2) + 0.75f;    // the left side 
    float zd = -10.0f; 
    float yd = -5.3f; 
	//------------------------------
	// Side 1 - Front face
	pVertices[0].position.x = left;	// Vertex co-ordinate.
	pVertices[0].position.y = yd;
	pVertices[0].position.z = zd;
	pVertices[0].u		  = 0;
	pVertices[0].v		  = 0;
	
	pVertices[1].position.x = left;
	pVertices[1].position.y = yd + d;
	pVertices[1].position.z = zd;
	pVertices[1].u		  = 0;
	pVertices[1].v		  = 1;

	pVertices[2].position.x = right;
	pVertices[2].position.y = yd + d;
	pVertices[2].position.z = zd;
	pVertices[2].u		  = 1;
	pVertices[2].v	      = 1;

	pVertices[3].position.x = right;
	pVertices[3].position.y = yd;
	pVertices[3].position.z = zd;
	pVertices[3].u		  = 1;
	pVertices[3].v	      = 0;
	
	pVertices[4].position.x = left;
	pVertices[4].position.y = yd;
	pVertices[4].position.z = zd;
	pVertices[4].u		  = 0;
	pVertices[4].v	      = 0;

	pVertices[5].position.x = right;
	pVertices[5].position.y = yd + d;
	pVertices[5].position.z = zd;
	pVertices[5].u		  = 1;
	pVertices[5].v	      = 1;
	
	// Unlock the vertex buffer...
	g_pVertexBuffer -> Unlock();
	return S_OK;
}

//==============================================================< LOADING THE MESHES > 
HRESULT LoadMesh_Skybox()
{
    HRESULT hr1 = m_pSkyBox.LoadMesh(m_pd3dDevice, "skybox2.x");
	//====================================================== matrix identity 
	D3DXMatrixIdentity(& m_pSkyBox.m_matLocal);
    //------------------------------------------------------- matrix identity 
	return (hr1);
}
//-----------------------------------------------------------------------------
HRESULT LoadMesh_Spacecraft_15()  // 
{
    HRESULT hr1 = g_MeshSC15.LoadMesh(m_pd3dDevice, "sc20.x");
    //====================================================== matrix identity 
    // calibrate the  space craft object
	D3DXMatrixIdentity(&g_MeshSC15.m_matLocal);
    //------------------------------------------------------- matrix identity 
	return (hr1);
}

HRESULT LoadMesh_Spacecraft_Patrol() // patrol spacecraft guards the space station
{
    HRESULT hr1 = g_MeshSCPatrol.LoadMesh(m_pd3dDevice, "scPatrol.x");
    //====================================================== matrix identity 
    // calibrate the  space craft object
	D3DXMatrixIdentity(&g_MeshSCPatrol.m_matLocal);
    //---------------------------------------------< LOAD UP INITIAL POSITION >
     //---------------------------------< initial look at >
	g_MeshSCPatrol.m_matLocal._31 = -10;
	g_MeshSCPatrol.m_matLocal._32 = 0;
	g_MeshSCPatrol.m_matLocal._33 = -10;
	//--------------------------------- < initial position > 
	g_MeshSCPatrol.m_matLocal._41 = -135;
	g_MeshSCPatrol.m_matLocal._42 = -10;
	g_MeshSCPatrol.m_matLocal._43 = -560;
    //------------------------------------------------------- matrix identity 
	return (hr1);
}

HRESULT LoadMesh_Engine()
{
    HRESULT hr1 = m_Engine1.LoadMesh(m_pd3dDevice, "Spacecraft\\Engine\\RocketMotor.x");
    HRESULT hr2 = m_Engine2.LoadMesh(m_pd3dDevice, "Spacecraft\\Engine\\RocketMotor.x");
    //====================================================== matrix identity 
    // calibrate the  space craft object
	D3DXMatrixIdentity(&m_Engine1.m_matLocal);
    D3DXMatrixIdentity(&m_Engine2.m_matLocal);
    //------------------------------------------------------- matrix identity 
	return (hr1 || hr2);
}
HRESULT LoadMesh_Missile()
{
    HRESULT hr1 = m_Missile.LoadMesh(m_pd3dDevice, "Spacecraft\\Missile\\cannon1.x");
    //====================================================== matrix identity 
    // calibrate the  space craft object
	D3DXMatrixIdentity(&m_Missile.m_matLocal);
    //------------------------------------------------------- matrix identity 
	return (hr1);
}

HRESULT LoadMesh_SpaceStation()
{
   HRESULT hr1 = g_MeshStationV.LoadMesh(m_pd3dDevice, "StationV4.x");
	//====================================================== matrix identity 
	D3DXMatrixIdentity(&g_MeshStationV.m_matLocal);
    //------------------------------------------------------- matrix identity 
	return (hr1);
}
HRESULT LoadMesh_SupplyRepair()
{
   HRESULT hr1 = g_SupplyRepair.LoadMesh(m_pd3dDevice, "SupplyRepair.x");
	//====================================================== matrix identity 
	D3DXMatrixIdentity(&g_SupplyRepair.m_matLocal);
    //------------------------------------------------------- matrix identity 
	return (hr1);
}


HRESULT LoadMesh_HyperSpace()
{
   HRESULT hr1 = g_MeshHyperSpace.LoadMesh(m_pd3dDevice, "hspace.x");
	//====================================================== matrix identity 
	D3DXMatrixIdentity(&g_MeshHyperSpace.m_matLocal);
    //------------------------------------------------------- matrix identity 
	return (hr1);
}


HRESULT LoadMesh_AlienCity()
{

	HRESULT hr1 = g_CityMesh.LoadMeshDir(m_pd3dDevice, "the_city.x", "city\\");
	g_TheCity.Init(1.0f);
	//====================================================== matrix identity 
	D3DXMatrixIdentity(&g_MeshAlienCity.m_matLocal);
    //------------------------------------------------------- matrix identity 
	// Dragons
	HRESULT hr2 = g_DragonMesh.LoadMeshDir(m_pd3dDevice, "dragon.x", "dragon\\");
	g_TheDragons[0].Spawn("curve1.dat","dragon\\");
	g_TheDragons[1].Spawn("curve2.dat","dragon\\");
	g_TheDragons[2].Spawn("curve3.dat","dragon\\");
	g_TheDragons[3].Spawn("curve4.dat","dragon\\");
	return (hr1 | hr2);
}
//==============================================================< LOADING THE MESHES > 

VOID SetupMaterial()
{
    // Define a material.
	// Reflects only diffuse colour.
	D3DMATERIAL9 Mtl;
    ZeroMemory(&Mtl, sizeof(D3DMATERIAL9));
    Mtl.Diffuse.r = 1.0f;
	Mtl.Diffuse.g = 1.0f;
    Mtl.Diffuse.b = 1.0f;
    Mtl.Diffuse.a = 1.0f;
    m_pd3dDevice -> SetMaterial(&Mtl);
}

//-----------------------------------------------------------------------------
// Initialise the light.
VOID SetupLights()
{
	//-------------------< SET UP MATERIAL > 
    D3DMATERIAL9 material;
    ZeroMemory(&material, sizeof(material));
	material.Ambient.r = 1.0f;
    material.Ambient.g = 1.0f;
    material.Ambient.b = 1.0f;
    material.Ambient.a = 1.0f;
    m_pd3dDevice -> SetMaterial(&material);
//    m_pd3dDevice -> SetRenderState(D3DRS_AMBIENT,D3DCOLOR_ARGB(0,255,255,255));

	m_pd3dDevice -> SetRenderState( D3DRS_AMBIENT, 0x00AAAAAA);


/*
	// Define a light - possesses only a diffuse colour.
    D3DLIGHT9 Light1;
    ZeroMemory(&Light1, sizeof(D3DLIGHT9));
    Light1.Type = D3DLIGHT_POINT;

	Light1.Diffuse.r = 1.0f;
	Light1.Diffuse.g = 1.0f;
	Light1.Diffuse.b = 1.0f;

	Light1.Specular.r = 1.0f;
	Light1.Specular.g = 1.0f;
	Light1.Specular.b = 1.0f;
 
	Light1.Position.x = 50.0f;
	Light1.Position.y = 100.0f;
	Light1.Position.z = -100.0f;

	Light1.Attenuation0 = 1.0f; 
	Light1.Attenuation1 = 0.0f; 
	Light1.Attenuation2 = 0.0f;

    Light1.Range = 300.0f;

	*/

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

    m_pd3dDevice -> SetLight(0, &Light1);
    m_pd3dDevice -> LightEnable(0, TRUE);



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
    m_pd3dDevice -> SetLight(1, &Light2);
    m_pd3dDevice -> LightEnable(1, TRUE);



	// Select and enable the light.
    m_pd3dDevice -> SetLight(0, &Light1);
    m_pd3dDevice -> LightEnable(0, TRUE);
}
//-----------------------------------------------------------------------------
// Set up the view - the view and projection matrices.
void SetupViewMatrices()
{
	// Set up the view matrix.
	// This defines which way the 'camera' will look at, and which way is up.
    D3DXVECTOR3 vCamera(-10.0f, 0.0f, 0.0f);
    D3DXVECTOR3 vLookat(0.0f, 0.0f, 0.0f);
    D3DXVECTOR3 vUpVector(0.0f, 1.0f, 0.0f);
    D3DXMATRIX matView;
    D3DXMatrixLookAtLH( &matView, &vCamera, &vLookat, &vUpVector);
    m_pd3dDevice -> SetTransform(D3DTS_VIEW, &matView);
    //------------------------------------------------------------------
	// Set up the projection matrix.
	// This transforms 2D geometry into a 3D space.
    D3DXMATRIX matProj;
    D3DXMatrixPerspectiveFovLH(&matProj, D3DX_PI/4, 1.0f, 1.0f, 100.0f);
    m_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);
}

//================================================
// Render the scene.
//------------------------------------------------
// Space environment to test space craft controls
//=================================================
void Render() // PLAY GAME
{
  D3DXMATRIX     TransformMatrix;
  
     // Clear the backbuffer .
  m_pd3dDevice -> Clear(0, NULL, D3DCLEAR_TARGET | D3DCLEAR_ZBUFFER, D3DCOLOR_XRGB(0, 0, 0), 1.0f, 0);

  // Begin the scene
  if (SUCCEEDED(m_pd3dDevice -> BeginScene()))
  {

    m_pd3dDevice -> SetRenderState(D3DRS_CULLMODE, D3DCULL_NONE ); // draws the inside of the station  
   
	
	//========================================================================================== SPACE STATION
	// STACECRAFT 15 & SPACECRAFT PATROL
	//--------------------------------------------------------------------------------------------------------
	// SPACECRAFT PATROL
	//  Desc - The space craft moves arouns space and is followed by the camera 
	// The space craft should be abble to dock with the space station 
	// Docking sequence fly in to the slot and the run an avi docking sequence
    //------------------------------------------------------------------------
    // SPACECRAFT PATROL
	//     Guards the space station 
	//========================================================================================================
	// Matrices for pitch, yaw and roll
	D3DXMATRIX matPitch, matYaw, matRoll , matPos;
	//----------------------------------------------
	D3DXVECTOR3 vRight, vUp, vLook, vPos;
    FLOAT fRoll, fPitch, fYaw ,fspeed,fspeedV,fspeedH;
	fRoll = fPitch = fYaw = 0.0f;
    //-------------------------------------------<spacecraft patraol > 
    FLOAT fRollp, fPitchp, fYawp ,fspeedp;
	fRollp = fPitchp = fYawp = 0.0f;
    //===========================================//
	// SPACECRAFT PATROL
	//     Guards the space station 
	//===========================================//
    // AUTO PILOT SEQUENCE
	//----------------------<>
	//-------------------------------------------< spacecraft patraol pitch-yaw-roll > 
	fPitchp  = 0.45f;  // temp auto pilot    
	fYawp    = 3.1f;    
    fRollp   = 0.85f;   
	//-------------------------------------------< spacecraft patrol speed >
	fspeedp  = -0.25f;
	//-------------------------------------------< matrix data >
	vRight.x = g_MeshSCPatrol.m_matLocal._11; 
	vRight.y = g_MeshSCPatrol.m_matLocal._12; 
	vRight.z = g_MeshSCPatrol.m_matLocal._13;
	//---------------------------------
	vUp.x    = g_MeshSCPatrol.m_matLocal._21;
	vUp.y    = g_MeshSCPatrol.m_matLocal._22;
	vUp.z    = g_MeshSCPatrol.m_matLocal._23;
	//----------------------------------
	vLook.x  = g_MeshSCPatrol.m_matLocal._31;
	vLook.y  = g_MeshSCPatrol.m_matLocal._32;
	vLook.z  = g_MeshSCPatrol.m_matLocal._33;
	//---------------------------------
	vPos.x   = g_MeshSCPatrol.m_matLocal._41;
	vPos.y   = g_MeshSCPatrol.m_matLocal._42;
	vPos.z   = g_MeshSCPatrol.m_matLocal._43;
	//========================================
	// recalibration after rotations 
    D3DXVec3Normalize(&vLook, &vLook);
	D3DXVec3Cross(&vRight, &vUp, &vLook);  
    D3DXVec3Normalize(&vRight, &vRight);
	D3DXVec3Cross(&vUp, &vLook, &vRight); 
    D3DXVec3Normalize(&vUp, &vUp);
	//---------------------------------------------<Input Data>
	D3DXMatrixRotationAxis(&matPitch, &vRight, fPitch );
	D3DXMatrixRotationAxis(&matYaw, &vUp, fYaw ); 
    D3DXMatrixRotationAxis(&matRoll, &vLook, fRoll);
	//----------------------------------------------------<Lateral position>
	// rotate the LOOK & RIGHT Vectors about the UP Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matYaw); 
	D3DXVec3TransformCoord(&vRight, &vRight, &matYaw); 
	// rotate the LOOK & UP Vectors about the RIGHT Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matPitch); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matPitch); 
	// rotate the RIGHT & UP Vectors about the LOOK Vector
	D3DXVec3TransformCoord(&vRight, &vRight, &matRoll); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matRoll); 
    //
    //================================================= velocity and position update
	vPos += fspeedp  * vLook;  // THRUST
    //================================================< PILOT COCKPIT CAMERA VIEW >
	//------------------------------------------------- update the spacecraft matrix
	g_MeshSCPatrol.m_matLocal._11 = vRight.x; 
	g_MeshSCPatrol.m_matLocal._12 = vRight.y; 
	g_MeshSCPatrol.m_matLocal._13 = vRight.z;
    //---------------------------------< Upward direction of spacecraft>
	g_MeshSCPatrol.m_matLocal._21 = vUp.x; 
	g_MeshSCPatrol.m_matLocal._22 = vUp.y; 
	g_MeshSCPatrol.m_matLocal._23 = vUp.z;
	//-------------------------------- < Looking forward facing >
	g_MeshSCPatrol.m_matLocal._31 = vLook.x; 
	g_MeshSCPatrol.m_matLocal._32 = vLook.y; 
	g_MeshSCPatrol.m_matLocal._33 = vLook.z;
	//------------------------------- < POSITION xyz >
	g_MeshSCPatrol.m_matLocal._41 =  vPos.x;
	g_MeshSCPatrol.m_matLocal._42 =  vPos.y;
	g_MeshSCPatrol.m_matLocal._43 =  vPos.z;
	//================================================================< SPACECRAFT PATROL >
	fPitch  = g_RotateSpeedX;    
	fYaw    = g_RotateSpeedY;    
    fRoll   =  g_RotateSpeedZ;   
	//-----------------------------<>

	fspeed  = g_ThePlayer.g_Speed;
    fspeedV = g_ThePlayer.g_SpeedV;
    fspeedH = g_ThePlayer.g_SpeedH;

    //----------------------------------------------------------
    D3DXMATRIX   matScale;
	//========================================================
	// SPACECRAFT 15
	//========================================================
	vRight.x = g_MeshSC15.m_matLocal._11; 
	vRight.y = g_MeshSC15.m_matLocal._12; 
	vRight.z = g_MeshSC15.m_matLocal._13;
	//---------------------------------
	vUp.x    = g_MeshSC15.m_matLocal._21;
	vUp.y    = g_MeshSC15.m_matLocal._22;
	vUp.z    = g_MeshSC15.m_matLocal._23;
	//----------------------------------
	vLook.x  = g_MeshSC15.m_matLocal._31;
	vLook.y  = g_MeshSC15.m_matLocal._32;
	vLook.z  = g_MeshSC15.m_matLocal._33;
	//---------------------------------
	vPos.x   = g_MeshSC15.m_matLocal._41;
	vPos.y   = g_MeshSC15.m_matLocal._42;
	vPos.z   = g_MeshSC15.m_matLocal._43;
	//========================================
	// recalibration after rotations 
    D3DXVec3Normalize(&vLook, &vLook);
	D3DXVec3Cross(&vRight, &vUp, &vLook);  
    D3DXVec3Normalize(&vRight, &vRight);
	D3DXVec3Cross(&vUp, &vLook, &vRight); 
    D3DXVec3Normalize(&vUp, &vUp);
	//---------------------------------------------<Input Data>
    D3DXMatrixRotationAxis(&matPitch, &vRight, fPitch );
	D3DXMatrixRotationAxis(&matYaw, &vUp, fYaw ); 
    D3DXMatrixRotationAxis(&matRoll, &vLook, fRoll);
	//----------------------------------------------------<Lateral position>
	// rotate the LOOK & RIGHT Vectors about the UP Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matYaw); 
	D3DXVec3TransformCoord(&vRight, &vRight, &matYaw); 
	// rotate the LOOK & UP Vectors about the RIGHT Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matPitch); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matPitch); 
	// rotate the RIGHT & UP Vectors about the LOOK Vector
	D3DXVec3TransformCoord(&vRight, &vRight, &matRoll); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matRoll); 
    //
    //================================================= velocity and position update
	vPos += fspeed  * vLook;  // THRUST
	vPos += fspeedV * vUp;    // VERTICAL LIFT ASCENT / DECENT Rocket Motors 
    vPos += fspeedH * vRight; // HORIZONTAL Lateral Rocket Motors 
    //================================================< PILOT COCKPIT CAMERA VIEW >
	// important need to be here to keep in syncronisation with the craft movements
    D3DXMATRIX V,E;
 	PilotCam.pitch(fPitch);
    PilotCam.roll(fRoll);
    PilotCam.yaw(fYaw);
    //---------------------------
    PilotCam.setPosition(&vPos); // spacecraft position
    PilotCam.getViewMatrix(&V);
    //=============================< ENGINE >
    Engine.pitch(fPitch);
    Engine.roll(fRoll);
    Engine.yaw(fYaw);
    //---------------------------
    Engine.setPosition(&vPos); // spacecraft position
    Engine.getViewMatrix(&E);
    //------------------------------------------------- update the spacecraft matrix
	g_MeshSC15.m_matLocal._11 = vRight.x; 
	g_MeshSC15.m_matLocal._12 = vRight.y; 
	g_MeshSC15.m_matLocal._13 = vRight.z;
    //---------------------------------< Upward direction of spacecraft>
	g_MeshSC15.m_matLocal._21 = vUp.x; 
	g_MeshSC15.m_matLocal._22 = vUp.y; 
	g_MeshSC15.m_matLocal._23 = vUp.z;
	//-------------------------------- < Looking forward facing >
	g_MeshSC15.m_matLocal._31 = vLook.x; 
	g_MeshSC15.m_matLocal._32 = vLook.y; 
	g_MeshSC15.m_matLocal._33 = vLook.z;
	//------------------------------- < POSITION xyz >
	g_MeshSC15.m_matLocal._41 = vPos.x;
	g_MeshSC15.m_matLocal._42 = vPos.y;
	g_MeshSC15.m_matLocal._43 = vPos.z;
	//===========================================<Space Craft Landing Gear Control>




    if (( g_MeshSC15.m_matLocal._43 < -600) && (m_nav_comp_JTH == true)) { // sound ok 
       // The navigational computer(R2)  will signal that it is ok to make the 
       // jump to hyper space after the spacecraft is a certain dispance from 
		 // the space station. 
	   m_soundObject.PlaySegment(3);    // R2 signal ok to jump to hyperspace
	   m_soundObject.SetPosition(0,0,0); 
       m_nav_comp_JTH = false;    // signal jump to hyperspace 
    }

    //========================================================================================== SPACE STATION
    // SKYBOX 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The sky box is the space environment stars and galaxy in the  
	//        form the background from the following book
	//        special effects Game programming with direct X
	//        ISBN 1-931841- 06-03
	//========================================================================================================
	 D3DXMATRIX TransformMatrixSB;
	 //------------------------------------
	D3DXQUATERNION RotationSB, ScalingRotationSB;
	D3DXQuaternionRotationYawPitchRoll(&RotationSB,0,0,0);
	D3DXQuaternionRotationYawPitchRoll(&ScalingRotationSB, 0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 ScalingCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 RotationCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 TranslateSB(0.0f  , 0.0f, 0.0f);
	D3DXVECTOR3 ScalingSB(500.0f, 500.0f, 500.0f); // scale
	//------------------------------------------------------
    switch (g_icameraMode ){ 
    case 1: // internal 
		D3DXMatrixTransformation(&TransformMatrixSB, 
			                     &ScalingCentreSB, 
								 &ScalingRotationSB, 
								 &ScalingSB, 
								 &RotationCentreSB,
								 &RotationSB, 
								 &TranslateSB);
								 
        break;
    case 2: // external 
   	    D3DXMatrixTransformation(&TransformMatrixSB, 
			                     &ScalingCentreSB, 
								 &ScalingRotationSB, 
								 &ScalingSB, 
								 &RotationCentreSB,
								 &RotationSB, 
								 &TranslateSB);; 
								 
      break;
	 }


	m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrixSB);
	// Scaling also scales the normals in a mesh - so, tell Direct3D
	// to re-compute normals as rendering take splace - This takes
	// time however!
    // Render the skybox
	m_pSkyBox.Render(m_pd3dDevice); // render mesh 
	
	    //========================================================================================== SPACE STATION
		// STACE STATION
		//--------------------------------------------------------------------------------------------------------
		// Desc - The space station is located at the origin and spins around the z-axis
		// the space station can provide fuel and repairs and supplies 
		//========================================================================================================
		D3DXMATRIX TransformMatrix2;
		g_RotateAngleX2 = 0;
		g_RotateAngleY2 = 0;
		g_RotateAngleZ2 = 3.141f; // 180 degree position
		//------------------------------------
		D3DXQUATERNION Rotation2, ScalingRotation2;
		D3DXQuaternionRotationYawPitchRoll(&Rotation2,
			                               g_RotateAngleX2, 
										   g_RotateAngleY2, g_RotateAngleZ2);
		D3DXQuaternionRotationYawPitchRoll(&ScalingRotation2, 0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 ScalingCentre2(0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 RotationCentre2(0.0f, 0.0f, 0.0f);
        // POSITION OF THE SPACE STATION AT ORIGIN    
		D3DXVECTOR3 Translate2(0.0f  , 0.0f, 0.0f);
		D3DXVECTOR3 Scaling2(2.5, 2.5, 2.5); // scale
		D3DXMatrixTransformation(&TransformMatrix2, 
			                     &ScalingCentre2, 
								 &ScalingRotation2, 
								 &Scaling2, 
								 &RotationCentre2,
								 &Rotation2, 
								 &Translate2);
		m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrix2);

		// Scaling also scales the normals in a mesh - so, tell Direct3D
		// to re-compute normals as rendering take splace - This takes
		// time however!
		g_MeshStationV.Render(m_pd3dDevice); // render mesh 


		
		//======================================================< SPACECRAFT ENGINES >
        // ENGINES - PATROL
	    //--------------------------------------------------------------------------------------------------------
	    // Desc - The engine is flaming from the rear of spacecraft as expected    
	    //--------------------------------------------------------------< RENDER ENGINE>
        // RENDER  Draw engine
        m_pd3dDevice->SetTransform( D3DTS_WORLD , &g_MeshSCPatrol.m_matLocal ); // lock cockpit to spacecraft
        m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );    
		m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
        m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
        //---------------------------------------------< Rener the rocket motors >
	    m_Engine2.Render(m_pd3dDevice); // render mesh 
		m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );    
	    
        //========================================================================================== SPACE STATION
		// STACECRAFT PATROL
		//--------------------------------------------------------------------------------------------------------
		// Desc - The patrol space craft orbits the space station to guard aginst attach 
		// or clear stray Astroids  
		//========================================================================================================
	    D3DXMatrixScaling( &matScale, 0.1f, 0.1f, 0.1f );  // spacecraft scale  
        D3DXMatrixMultiply( &g_MeshSCPatrol.m_matLocal, &matScale,  &g_MeshSCPatrol.m_matLocal );
	    m_pd3dDevice -> SetTransform( D3DTS_WORLD, &g_MeshSCPatrol.m_matLocal  );
	    //---------------------------------------------< Rener the spacecraft >
	    g_MeshSCPatrol.Render(m_pd3dDevice);   // render mesh



    //====================================================================< SPACECRAFT WEAPON = MISSILE >
    // MISSILE 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The missile is shot from the space craft possition   
	//        in the look at direction 
	//========================================================================================================
	 D3DXMATRIX TransformMatrixM;
	 //------------------------------------
 	D3DXQUATERNION RotationM, ScalingRotationM;
	D3DXQuaternionRotationYawPitchRoll(&RotationM,0,0,0);
	D3DXQuaternionRotationYawPitchRoll(&ScalingRotationM, 0.0f, 0.0f, 0.0f);
	//----------------------------------------------------------------------
	D3DXVECTOR3 ScalingCentreM(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 RotationCentreM(0.0f, 0.0f, 0.0f);
    D3DXVECTOR3 TranslateM(0.0f  , 0.0f, 0.0f);
	//=====================================================< FIRE THE BLASTER LASER >
	//D3DXVECTOR3  mPos( 0,0,0 );  // sample the spacecraft player position
    //D3DXVECTOR3 mLook( 0,0,0 ); // sample the spacecraft player look at 

    if (m_bFire) // fire the laser cannon 
	{ 
 	  //----------------------------< SAMPLE THE POSITION OF THE > 
	  if (m_bSampleSCState) {      // sample the position of the space craft
        //--------------------------------- update the spacecraft matrix
	    m_Missile.m_matLocal._11 = vRight.x; 
	    m_Missile.m_matLocal._12 = vRight.y; 
	    m_Missile.m_matLocal._13 = vRight.z;
        //---------------------------------< Upward direction of spacecraft>
	    m_Missile.m_matLocal._21 = vUp.x; 
	    m_Missile.m_matLocal._22 = vUp.y; 
	    m_Missile.m_matLocal._23 = vUp.z;
	    //-------------------------------- < Looking forward facing >
	    m_Missile.m_matLocal._31 = vLook.x; 
	    m_Missile.m_matLocal._32 = vLook.y; 
	    m_Missile.m_matLocal._33 = vLook.z;
	    //-------------------------------- < POSITION xyz >
	    m_Missile.m_matLocal._41 = vPos.x;
	    m_Missile.m_matLocal._42 = vPos.y;
	    m_Missile.m_matLocal._43 = vPos.z;
        // Development
        m_bSampleSCState = false; // switch off sample until fire complete
	  }   
	  //------------------------------- < POSITION xyz >
	  if (m < 40) {
        m += 1;
		//---------
		m_Missile.m_matLocal._41 += (m*m) * 0.1f * -m_Missile.m_matLocal._31;
	    m_Missile.m_matLocal._42 += (m*m) * 0.1f * -m_Missile.m_matLocal._32;
	    m_Missile.m_matLocal._43 += (m*m) * 0.1f * -m_Missile.m_matLocal._33 ;
	    //-------------------------------------------------------------
        m_pd3dDevice->SetTransform( D3DTS_WORLD , &m_Missile.m_matLocal ); // lock cockpit to spacecraft    
        //--------------------------------------------------------------< RENDER MISSILE>
		m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );    
        // RENDER  Draw missile
        m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
        m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
        //--------------------------------------------------------------
	    m_Missile.Render(m_pd3dDevice); // render mesh 
    
	  } else {
	    m = 0;
	    m_bFire =false;
		m_bSampleSCState = true; // switch on ready for sample state of spacecraft 
	  }
	}  // end fire laser canon weapon
	//=====================================================< FIRE THE BLASTER LASER >
	//
    //========================================================< SPACECRAFT ENGINES >
    // ENGINES 
	//-----------------------------------------------------------------------------
	// Desc - The engine is flaming from the rear of spacecraft as expected    
	//--------------------------------------------------------------< RENDER ENGINE>
    // RENDER  Draw engine
    m_pd3dDevice->SetTransform( D3DTS_WORLD , &g_MeshSC15.m_matLocal ); // lock cockpit to spacecraft

    m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );    
	m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
    m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
    //---------------------------------------------< Rener the rocket motors >
	m_Engine1.Render(m_pd3dDevice); // render mesh 
	m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );    
    //--------------------------------------------<Switch VIEWS COCKPIT / REMOTE>
	 switch (g_icameraMode ){
	 case 1:

		//==================================================================< COCKPIT >
		// The section draws the cockpit bit map in the screen
		//-------------------------------------------------------
	    // Enable alpha blending so we can use transparent textures
        m_pd3dDevice->SetRenderState(D3DRS_ALPHABLENDENABLE, TRUE); // on to display the Cockpit blend
        m_pd3dDevice->SetTransform(D3DTS_WORLD , &g_MeshSC15.m_matLocal  ); // lock cockpit to spacecraft
		// Select the texture, and initialise the texture stage state...
		m_pd3dDevice -> SetTexture(0, g_pCockpit_Forward);
        //---------------------------------------------------------------<SETRENDER>
        //Set how the texture should be blended (use alpha)
        m_pd3dDevice->SetRenderState(D3DRS_SRCBLEND, D3DBLEND_SRCALPHA);
        m_pd3dDevice->SetRenderState(D3DRS_DESTBLEND, D3DBLEND_INVSRCALPHA);
        //------------------------------------------------------------------<SETTEXTURE>
		// Render the contents of the vertex buffer.
        m_pd3dDevice -> SetStreamSource(0, g_pVertexBuffer, 0, sizeof(CUSTOMVERTEX_CPIT));
        m_pd3dDevice -> SetFVF(D3DFVF_CUSTOMVERTEX_CPIT);
        m_pd3dDevice -> DrawPrimitive(D3DPT_TRIANGLELIST, 0, 2);
		m_pd3dDevice -> SetRenderState(D3DRS_ALPHABLENDENABLE, FALSE); // off not display the Cockpit blend
        //==================================================================< COCKPIT >

        m_pd3dDevice -> SetTransform(D3DTS_VIEW, &V  );       // cockpit view

            break;
     case 2 : // external view 
           //=============================================================< CAMERA EXTRENAL POSITION  > 
		   D3DXVECTOR3 vCamera;  // external camera position and view 
           switch (m_CameraExPosition ){
	       case 1:
				  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -40.0f;
			      break;
           case 2:
			   	  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -120.0f;
			      break;
           case 3:
			   	  vCamera.x = 300.0f;
                  vCamera.y = 200.0f;
                  vCamera.z = -200.0f;
			      break;
           case 4:
			   	  vCamera.x = 50.0f;
                  vCamera.y = 5.0f;
                  vCamera.z = -500.0f;
			      break;
           
           }
           D3DXVECTOR3 vUpVector(0.0f, 1.0f, 0.0f);
           D3DXMATRIX matView;
           D3DXMatrixLookAtLH( &matView, &vCamera, &vPos, &vUpVector);
           //-------------------------------------------------------------< EXTERNAL CAMERA POSITION  > 
   	       D3DXMatrixScaling( &matScale, 0.1f, 0.1f, 0.1f );  // spacecraft scale  
           D3DXMatrixMultiply( &g_MeshSC15.m_matLocal, &matScale,  &g_MeshSC15.m_matLocal );
	       m_pd3dDevice -> SetTransform( D3DTS_WORLD, &g_MeshSC15.m_matLocal  );
		   //---------------------------------------------< Rener the spacecraft >
		   m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );    
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
		   g_MeshSC15.Render(m_pd3dDevice);   // render mesh
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE);
           //---------------------------------------------< view from a satalite camera >
		   m_pd3dDevice -> SetTransform(D3DTS_VIEW, &matView); // satelite view
		   break;
	 } // switch camera views


	 //----------------------------------------------------<PROJECTION MATRIX VIEW>
    D3DXMATRIX matProj;
	float fscnWidth  = 1024.0f;
	float fscnHeight = 768.0f;
	float fscnRatio = (fscnWidth / fscnHeight);

    D3DXMatrixPerspectiveFovLH( &matProj, 
		                       D3DX_PI * 0.25f, 
							   fscnRatio, 
							   1.0f, 
							   5000.0f);
    m_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);


        //========================================================================================== SPACE STATION 
		// Display the instructions to the user...
		g_Arial_10_Bold_Font -> DrawText(10, 0, D3DCOLOR_ARGB(255, 255, 255, 255), _T("Dragon Force -- GAME ASSIGENMENT"));

		if(m_fTime < 20.0f)		
		{
			g_Arial_20_Bold_Font -> DrawText(420, 160, D3DCOLOR_ARGB(255, 255, 255, 0), _T("Adrian Ashley"));
			g_Arial_10_Bold_Font -> DrawText(140, 180, D3DCOLOR_ARGB(255, 220, 220, 0), _T("Programming / Space Environment / Spacecraft Modelling & Dynamics / Spacestation Editing / Hyperspace / Story Development"));
		}
		else
			if(m_fTime < 40.0f)
			{
				g_Arial_20_Bold_Font -> DrawText(420, 160, D3DCOLOR_ARGB(255, 255, 255, 0), _T("Daniel Downes"));
				g_Arial_10_Bold_Font -> DrawText(140, 180, D3DCOLOR_ARGB(255, 220, 220, 0), _T("Programming / Alien City / Bezier Curves / Collision Detection / Physics /  Story Development / Sound Editing / End Music"));
			}
			else
				if(m_fTime < 60.0f)
				{
					g_Arial_20_Bold_Font -> DrawText(420, 160, D3DCOLOR_ARGB(255, 255, 255, 0), _T("Johnathan Haynes"));
					g_Arial_10_Bold_Font -> DrawText(250, 180, D3DCOLOR_ARGB(255, 220, 220, 0), _T("Programming / Spacecraft / Resources / Documentation / Story Development"));
				}
				else
					if(m_fTime < 80.0f)
					{
						g_Arial_20_Bold_Font -> DrawText(420, 160, D3DCOLOR_ARGB(255, 255, 255, 0), _T("Javid Mahdavi"));
						g_Arial_10_Bold_Font -> DrawText(260, 180, D3DCOLOR_ARGB(255, 220, 220, 0), _T("Programming / Quality Control / Testing / Story Development"));
					}

        
        //======================================================================================= 
        // End the scene.
        m_pd3dDevice -> EndScene();
    }
    // Present the backbuffer to the display.
    m_pd3dDevice -> Present(NULL, NULL, NULL, NULL);
}

//==============================================================================< ALIEN CITY >
// Render Hyperspace Transistion  .
//------------------------------------------------
// render the hyperspace jump transition 
//============================================================================================
void RenderHyperSpace() // PLAY GAME
{
  D3DXMATRIX     TransformMatrix;
  // Clear the backbuffer .
  m_pd3dDevice -> Clear(0, NULL, D3DCLEAR_TARGET | D3DCLEAR_ZBUFFER, D3DCOLOR_XRGB(0, 0, 0), 1.0f, 0);
  // Begin the scene
  if (SUCCEEDED(m_pd3dDevice -> BeginScene()))
  {
    //========================================================================================== SPACE STATION
	// STACE CRAFT 15
	//--------------------------------------------------------------------------------------------------------
	// Desc - The space craft moves arouns space and is followed by the camera 
	// The space craft should be abble to dock with the space station 
	// Docking sequence fly in to the slot and the run an avi docking sequence
	//========================================================================================================
	D3DXVECTOR3 vRight, vUp, vLook, vPos;
    FLOAT fRoll, fPitch, fYaw ,fspeed,fspeedV,fspeedH;
	fRoll = fPitch = fYaw = 0.0f;
    //------------------------------------------- 
	fPitch  = g_RotateSpeedX;    
	fYaw    = g_RotateSpeedY;    
    fRoll   =  g_RotateSpeedZ;   
	//------------------------
	fspeed  = g_ThePlayer.g_Speed;
    fspeedV = g_ThePlayer.g_SpeedV;
    fspeedH = g_ThePlayer.g_SpeedH;
	 //----------------------------------------------------------
    D3DXMATRIX   matScale;
	//========================================================
	// SPACECRAFT 15
	//========================================================
	//------------------------------------------
	vRight.x = g_MeshSC15.m_matLocal._11; 
	vRight.y = g_MeshSC15.m_matLocal._12; 
	vRight.z = g_MeshSC15.m_matLocal._13;
	//---------------------------------
	vUp.x    = g_MeshSC15.m_matLocal._21;
	vUp.y    = g_MeshSC15.m_matLocal._22;
	vUp.z    = g_MeshSC15.m_matLocal._23;
	//----------------------------------
	vLook.x  = g_MeshSC15.m_matLocal._31;
	vLook.y  = g_MeshSC15.m_matLocal._32;
	vLook.z  = g_MeshSC15.m_matLocal._33;
	//---------------------------------
	vPos.x   = g_MeshSC15.m_matLocal._41;
	vPos.y   = g_MeshSC15.m_matLocal._42;
	vPos.z   = g_MeshSC15.m_matLocal._43;
	//========================================
	// recalibration after rotations 
    D3DXVec3Normalize(&vLook, &vLook);
	D3DXVec3Cross(&vRight, &vUp, &vLook);  
    D3DXVec3Normalize(&vRight, &vRight);
	D3DXVec3Cross(&vUp, &vLook, &vRight); 
    D3DXVec3Normalize(&vUp, &vUp);
	//---------------------------------------------<Input Data>
    // Matrices for pitch, yaw and roll
	D3DXMATRIX matPitch, matYaw, matRoll , matPos;
	//
	D3DXMatrixRotationAxis(&matPitch, &vRight, fPitch );
	D3DXMatrixRotationAxis(&matYaw, &vUp, fYaw ); 
    D3DXMatrixRotationAxis(&matRoll, &vLook, fRoll);
	//----------------------------------------------------<Lateral position>
	// rotate the LOOK & RIGHT Vectors about the UP Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matYaw); 
	D3DXVec3TransformCoord(&vRight, &vRight, &matYaw); 
	// rotate the LOOK & UP Vectors about the RIGHT Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matPitch); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matPitch); 
	// rotate the RIGHT & UP Vectors about the LOOK Vector
	D3DXVec3TransformCoord(&vRight, &vRight, &matRoll); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matRoll); 
    //
    //================================================= velocity and position update
	vPos += fspeed  * vLook;  // THRUST
//	vPos += fspeedV * vUp;    // VERTICAL LIFT ASCENT / DECENT Rocket Motors 
//    vPos += fspeedH * vRight; // HORIZONTAL Lateral Rocket Motors 
    //================================================< PILOT COCKPIT CAMERA VIEW >
	// important need to be here to keep in syncronisation with the craft movements
    D3DXMATRIX V,E;
 	PilotCam.pitch(fPitch);
    PilotCam.roll(fRoll);
    PilotCam.yaw(fYaw);
    //---------------------------
    PilotCam.setPosition(&vPos); // spacecraft position
    PilotCam.getViewMatrix(&V);
    //=============================< ENGINE >
    Engine.pitch(fPitch);
    Engine.roll(fRoll);
    Engine.yaw(fYaw);
    //---------------------------
    Engine.setPosition(&vPos); // spacecraft position
    Engine.getViewMatrix(&E);
	//================================================< PILOT COCKPIT CAMERA VIEW >
    //------------------------------------------------- update the spacecraft matrix
	g_MeshSC15.m_matLocal._11 = vRight.x; 
	g_MeshSC15.m_matLocal._12 = vRight.y; 
	g_MeshSC15.m_matLocal._13 = vRight.z;
    //---------------------------------< Upward direction of spacecraft>
	g_MeshSC15.m_matLocal._21 = vUp.x; 
	g_MeshSC15.m_matLocal._22 = vUp.y; 
	g_MeshSC15.m_matLocal._23 = vUp.z;
	//-------------------------------- < Looking forward facing >
	g_MeshSC15.m_matLocal._31 = vLook.x; 
	g_MeshSC15.m_matLocal._32 = vLook.y; 
	g_MeshSC15.m_matLocal._33 = vLook.z;
	//------------------------------- < POSITION xyz >
	g_MeshSC15.m_matLocal._41 = vPos.x;
	g_MeshSC15.m_matLocal._42 = vPos.y;
	g_MeshSC15.m_matLocal._43 = vPos.z;
	//---------------------------------------------------------------------------

	//--------------------------------------------------------<REMOTE CAMERA VIEW>
    //========================================================================================== SPACE STATION
    // SKYBOX 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The sky box is the space environment stars and galaxy in the  
	//        form the background from the following book
	//        special effects Game programming with direct X
	//        ISBN 1-931841- 06-03
	//========================================================================================================
	 D3DXMATRIX TransformMatrixSB;
	 //------------------------------------
	D3DXQUATERNION RotationSB, ScalingRotationSB;
	D3DXQuaternionRotationYawPitchRoll(&RotationSB,0,0,0);
	D3DXQuaternionRotationYawPitchRoll(&ScalingRotationSB, 0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 ScalingCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 RotationCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 TranslateSB(0.0f  , 0.0f, 0.0f);
	D3DXVECTOR3 ScalingSB(900.0f, 900.0f, 900.0f); // scale
	//------------------------------------------------------

    switch (g_icameraMode ){ 
    case 1: // internal 
		D3DXMatrixTransformation(&TransformMatrixSB, 
			                     &ScalingCentreSB, 
								 &ScalingRotationSB, 
								 &ScalingSB, 
								 &RotationCentreSB,
								 &RotationSB, 
								  &vPos); //&TranslateSB);
								 
        break;
    case 2: // external 
   	    D3DXMatrixTransformation(&TransformMatrixSB, 
			                     &ScalingCentreSB, 
								 &ScalingRotationSB, 
								 &ScalingSB, 
								 &RotationCentreSB,
								 &RotationSB, 
								 &TranslateSB);; 
								 
      break;
	 }


	m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrixSB);
	// Scaling also scales the normals in a mesh - so, tell Direct3D
	// to re-compute normals as rendering take splace - This takes
	// time however!
    // Render the skybox
    m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
	m_pSkyBox.Render(m_pd3dDevice); // render mesh 
	m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 

	//========================================================================================== SPACE STATION
		// HYPERSPACE
		//--------------------------------------------------------------------------------------------------------
		// Desc - Spin the hyperspace vortex
		//========================================================================================================
		D3DXMATRIX TransformMatrix2;
		g_RotateAngleX2 = 0;
		g_RotateAngleY2 = 0;
		g_RotateAngleZ2 += 0.5f; // spin vortex
		//------------------------------------
		D3DXQUATERNION Rotation2, ScalingRotation2;
		D3DXQuaternionRotationYawPitchRoll(&Rotation2,
			                               g_RotateAngleX2, 
										   g_RotateAngleY2, g_RotateAngleZ2);
		D3DXQuaternionRotationYawPitchRoll(&ScalingRotation2, 0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 ScalingCentre2(0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 RotationCentre2(0.0f, 0.0f, 0.0f);
        // POSITION OF THE SPACE STATION SUPPLY AND REPAIR    
		D3DXVECTOR3 Translate2(0.0f  , 0.0f, 0.0f);
		D3DXVECTOR3 Scaling2(2.5, 2.5, 2.5); // scale
		D3DXMatrixTransformation(&TransformMatrix2, 
			                     &ScalingCentre2, 
								 &ScalingRotation2, 
								 &Scaling2, 
								 &RotationCentre2,
								 &Rotation2, 
								 &Translate2);
		m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrix2);

		// Scaling also scales the normals in a mesh - so, tell Direct3D
		// to re-compute normals as rendering take splace - This takes
		// time however!
		m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
		g_MeshHyperSpace.Render(m_pd3dDevice); // render mesh 
		m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 

   
    //====================================================================< SPACECRAFT ENGINE = MISSILE >
    // ENGINES 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The missile is shot from the space craft possition   
	//        in the look at direction 
	//========================================================================================================
    //--------------------------------------------------------------< RENDER ENGINE>
    // RENDER  Draw missile
    m_pd3dDevice->SetTransform( D3DTS_WORLD , &g_MeshSC15.m_matLocal ); // lock cockpit to spacecraft
    m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );
    m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
    m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
    //---------------------------------------------< Rener the spacecraft >
    m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
	m_Engine1.Render(m_pd3dDevice); // render mesh 
	m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 
	m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );
 //--------------------------------------------<Switch VIEWS COCKPIT / REMOTE>
	 switch (g_icameraMode ){
	 case 1:
/*
		//==================================================================< COCKPIT >
		// The section draws the cockpit bit map in the screen
		//-------------------------------------------------------
	    // Enable alpha blending so we can use transparent textures
        m_pd3dDevice->SetRenderState(D3DRS_ALPHABLENDENABLE, TRUE); // on to display the Cockpit blend
        m_pd3dDevice->SetTransform(D3DTS_WORLD , &g_MeshSC15.m_matLocal  ); // lock cockpit to spacecraft
		// Select the texture, and initialise the texture stage state...
		m_pd3dDevice -> SetTexture(0, g_pCockpit_Forward);
        //---------------------------------------------------------------<SETRENDER>
        // Enable the Z buffer, since we're dealing with 3D geometry.
        m_pd3dDevice -> SetRenderState(D3DRS_ZENABLE, D3DZB_TRUE);
        // Turn on culling. Render only faces that are pointing towards the viewport.
        m_pd3dDevice -> SetRenderState(D3DRS_CULLMODE, D3DCULL_NONE ); 
        //Set how the texture should be blended (use alpha)
        m_pd3dDevice->SetRenderState(D3DRS_SRCBLEND, D3DBLEND_SRCALPHA);
        m_pd3dDevice->SetRenderState(D3DRS_DESTBLEND, D3DBLEND_INVSRCALPHA);
        //------------------------------------------------------------------<SETTEXTURE>
        m_pd3dDevice -> SetTextureStageState(0, D3DTSS_COLORARG1, D3DTA_TEXTURE);
        m_pd3dDevice -> SetTextureStageState(0, D3DTSS_COLOROP, D3DTOP_SELECTARG1);
        //----------------------------------------------------------------
		// Render the contents of the vertex buffer.
        m_pd3dDevice -> SetStreamSource(0, g_pVertexBuffer, 0, sizeof(CUSTOMVERTEX_CPIT));
        m_pd3dDevice -> SetFVF(D3DFVF_CUSTOMVERTEX_CPIT);
        m_pd3dDevice -> DrawPrimitive(D3DPT_TRIANGLELIST, 0, 2);
		m_pd3dDevice -> SetRenderState(D3DRS_ALPHABLENDENABLE, FALSE); // off not display the Cockpit blend
        //==================================================================< COCKPIT >
		*/
        m_pd3dDevice -> SetTransform(D3DTS_VIEW, &V  );       // cockpit view

            break;
     case 2 : // external view 
           //=============================================================< CAMERA EXTRENAL POSITION  > 
		   D3DXVECTOR3 vCamera;  // external camera position and view 
                 switch (m_CameraExPosition ){
	       case 1:
				  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -40.0f;
			      break;
           case 2:
			   	  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -120.0f;
			      break;
           case 3:
			   	  vCamera.x = 300.0f;
                  vCamera.y = 200.0f;
                  vCamera.z = -200.0f;
			      break;
           case 4:
			   	  vCamera.x = 50.0f;
                  vCamera.y = 5.0f;
                  vCamera.z = -500.0f;
			      break;
           case 5:
			   	  vCamera.x = 50.0f;
                  vCamera.y = 10.0f;
                  vCamera.z = 1200.0f;
			      break;
           
           }

		  
           D3DXVECTOR3 vUpVector(0.0f, 1.0f, 0.0f);
           D3DXMATRIX matView;
           D3DXMatrixLookAtLH( &matView, &vCamera, &vPos, &vUpVector);
           //-------------------------------------------------------------< EXTERNAL CAMERA POSITION  > 
   	       D3DXMatrixScaling( &matScale, 0.1f, 0.1f, 0.1f );  // spacecraft scale  
           D3DXMatrixMultiply( &g_MeshSC15.m_matLocal, &matScale,  &g_MeshSC15.m_matLocal );
	       m_pd3dDevice -> SetTransform( D3DTS_WORLD, &g_MeshSC15.m_matLocal  );
		   //---------------------------------------------< Rener the spacecraft >
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
		   g_MeshSC15.Render(m_pd3dDevice);   // render mesh
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE);
           //---------------------------------------------< view from a satalite camera >
		   m_pd3dDevice -> SetTransform(D3DTS_VIEW, &matView); // satelite view
		   break;
		
	 } // switch camera views


	 //----------------------------------------------------<PROJECTION MATRIX VIEW>
    D3DXMATRIX matProj;
	float fscnWidth  = 1024.0f;
	float fscnHeight = 768.0f;
	float fscnRatio = (fscnWidth / fscnHeight);

    D3DXMatrixPerspectiveFovLH( &matProj, 
		                       D3DX_PI * 0.25f, 
							   fscnRatio, 
							   1.0f, 
							   9000.0f);
    m_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);

        //=================================< SPACE CRAFT  >
		if(m_fTime < 60.0f)
				{
					g_Arial_20_Bold_Font -> DrawText(420, 160, D3DCOLOR_ARGB(255, 255, 255, 0), _T("Johnathan Haynes"));
					g_Arial_10_Bold_Font -> DrawText(250, 180, D3DCOLOR_ARGB(255, 220, 220, 0), _T("Programming / Spacecraft / Resources / Documentation / Story Development"));
				}
				else
					if(m_fTime < 80.0f)
					{
						g_Arial_20_Bold_Font -> DrawText(420, 160, D3DCOLOR_ARGB(255, 255, 255, 0), _T("Javid Mahdavi"));
						g_Arial_10_Bold_Font -> DrawText(260, 180, D3DCOLOR_ARGB(255, 220, 220, 0), _T("Programming / Quality Control / Testing / Story Development"));
					}

        //======================================================================================= 
        // End the scene.
        m_pd3dDevice -> EndScene();
    }
    // Present the backbuffer to the display.
    m_pd3dDevice -> Present(NULL, NULL, NULL, NULL);
}

//==============================================================================< ALIEN CITY >
// Render Astroid Field .
//------------------------------------------------
// After the hyperspace jump from the space station  
// land and refuel at the Supply Spacestation located i the centre of the astroid field
//============================================================================================
void RenderAstroidField() // PLAY GAME
{
  D3DXMATRIX     TransformMatrix;
  // Clear the backbuffer .
  m_pd3dDevice -> Clear(0, NULL, D3DCLEAR_TARGET | D3DCLEAR_ZBUFFER, D3DCOLOR_XRGB(0, 0, 0), 1.0f, 0);
  // Begin the scene
  if (SUCCEEDED(m_pd3dDevice -> BeginScene()))
  {
    //========================================================================================== SPACE STATION
	// STACE CRAFT 15
	//--------------------------------------------------------------------------------------------------------
	// Desc - The space craft moves arouns space and is followed by the camera 
	// The space craft should be abble to dock with the space station 
	// Docking sequence fly in to the slot and the run an avi docking sequence
	//========================================================================================================
	D3DXVECTOR3 vRight, vUp, vLook, vPos;
    FLOAT fRoll, fPitch, fYaw ,fspeed,fspeedV,fspeedH;
	fRoll = fPitch = fYaw = 0.0f;
    //------------------------------------------- 
	fPitch  = g_RotateSpeedX;    
	fYaw    = g_RotateSpeedY;    
    fRoll   =  g_RotateSpeedZ;   
	//------------------------
	fspeed  = g_ThePlayer.g_Speed;
    fspeedV = g_ThePlayer.g_SpeedV;
    fspeedH = g_ThePlayer.g_SpeedH;
	 //----------------------------------------------------------
    D3DXMATRIX   matScale;
	//========================================================
	// SPACECRAFT 15
	//========================================================
	//------------------------------------------
	vRight.x = g_MeshSC15.m_matLocal._11; 
	vRight.y = g_MeshSC15.m_matLocal._12; 
	vRight.z = g_MeshSC15.m_matLocal._13;
	//---------------------------------
	vUp.x    = g_MeshSC15.m_matLocal._21;
	vUp.y    = g_MeshSC15.m_matLocal._22;
	vUp.z    = g_MeshSC15.m_matLocal._23;
	//----------------------------------
	vLook.x  = g_MeshSC15.m_matLocal._31;
	vLook.y  = g_MeshSC15.m_matLocal._32;
	vLook.z  = g_MeshSC15.m_matLocal._33;
	//---------------------------------
	vPos.x   = g_MeshSC15.m_matLocal._41;
	vPos.y   = g_MeshSC15.m_matLocal._42;
	vPos.z   = g_MeshSC15.m_matLocal._43;
	//========================================
	// recalibration after rotations 
    D3DXVec3Normalize(&vLook, &vLook);
	D3DXVec3Cross(&vRight, &vUp, &vLook);  
    D3DXVec3Normalize(&vRight, &vRight);
	D3DXVec3Cross(&vUp, &vLook, &vRight); 
    D3DXVec3Normalize(&vUp, &vUp);
	//---------------------------------------------<Input Data>
    // Matrices for pitch, yaw and roll
	D3DXMATRIX matPitch, matYaw, matRoll , matPos;
	//
	D3DXMatrixRotationAxis(&matPitch, &vRight, fPitch );
	D3DXMatrixRotationAxis(&matYaw, &vUp, fYaw ); 
    D3DXMatrixRotationAxis(&matRoll, &vLook, fRoll);
	//----------------------------------------------------<Lateral position>
	// rotate the LOOK & RIGHT Vectors about the UP Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matYaw); 
	D3DXVec3TransformCoord(&vRight, &vRight, &matYaw); 
	// rotate the LOOK & UP Vectors about the RIGHT Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matPitch); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matPitch); 
	// rotate the RIGHT & UP Vectors about the LOOK Vector
	D3DXVec3TransformCoord(&vRight, &vRight, &matRoll); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matRoll); 
    //
    //================================================= velocity and position update
	vPos += fspeed  * vLook;  // THRUST
	vPos += fspeedV * vUp;    // VERTICAL LIFT ASCENT / DECENT Rocket Motors 
    vPos += fspeedH * vRight; // HORIZONTAL Lateral Rocket Motors 
    //================================================< PILOT COCKPIT CAMERA VIEW >
	// important need to be here to keep in syncronisation with the craft movements
    D3DXMATRIX V,E;
 	PilotCam.pitch(fPitch);
    PilotCam.roll(fRoll);
    PilotCam.yaw(fYaw);
    //---------------------------
    PilotCam.setPosition(&vPos); // spacecraft position
    PilotCam.getViewMatrix(&V);
    //=============================< ENGINE >
    Engine.pitch(fPitch);
    Engine.roll(fRoll);
    Engine.yaw(fYaw);
    //---------------------------
    Engine.setPosition(&vPos); // spacecraft position
    Engine.getViewMatrix(&E);
	//================================================< PILOT COCKPIT CAMERA VIEW >
    //------------------------------------------------- update the spacecraft matrix
	g_MeshSC15.m_matLocal._11 = vRight.x; 
	g_MeshSC15.m_matLocal._12 = vRight.y; 
	g_MeshSC15.m_matLocal._13 = vRight.z;
    //---------------------------------< Upward direction of spacecraft>
	g_MeshSC15.m_matLocal._21 = vUp.x; 
	g_MeshSC15.m_matLocal._22 = vUp.y; 
	g_MeshSC15.m_matLocal._23 = vUp.z;
	//-------------------------------- < Looking forward facing >
	g_MeshSC15.m_matLocal._31 = vLook.x; 
	g_MeshSC15.m_matLocal._32 = vLook.y; 
	g_MeshSC15.m_matLocal._33 = vLook.z;
	//------------------------------- < POSITION xyz >
	g_MeshSC15.m_matLocal._41 = vPos.x;
	g_MeshSC15.m_matLocal._42 = vPos.y;
	g_MeshSC15.m_matLocal._43 = vPos.z;
	//---------------------------------------------------------------------------
	//-------------------------------------<Space Craft Landing Gear Control>
    if (m_bLandingGear) 
    {
      m_soundObject.SetPosition(0,0,0); 
	  //m_soundObject.PlaySegment( 3 ); 
      m_bLandingGear = false;
	} //------------------------------------<Landing Gear Control > 
    if (m_bEnginePowerSwitch) // start the engines
	{
      m_soundObject.SetPosition(0,0,0); 
	  m_soundObject.PlaySegment( 1 );
      m_bEnginePowerSwitch = false; // enable startup
      m_bEngineOn = false ;          // engine is on 
	}  
	if (m_bEngineOn) // start the engines NOT USED 
	{
      m_soundObject.SetPosition(0,0,0); 
	  m_soundObject.PlaySegment( 2 );
	}
    if (m_bFire) // fire the laser cannon 
	{
 
		//--------------------------------------------<Fire projectile>
	}
	//--------------------------------------------------------<REMOTE CAMERA VIEW>
    //========================================================================================== SPACE STATION
    // SKYBOX 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The sky box is the space environment stars and galaxy in the  
	//        form the background from the following book
	//        special effects Game programming with direct X
	//        ISBN 1-931841- 06-03
	//========================================================================================================
	 D3DXMATRIX TransformMatrixSB;
	 //------------------------------------
	D3DXQUATERNION RotationSB, ScalingRotationSB;
	D3DXQuaternionRotationYawPitchRoll(&RotationSB,0,0,0);
	D3DXQuaternionRotationYawPitchRoll(&ScalingRotationSB, 0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 ScalingCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 RotationCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 TranslateSB(0.0f  , 0.0f, 0.0f);
	D3DXVECTOR3 ScalingSB(900.0f, 900.0f, 900.0f); // scale
	//------------------------------------------------------

    switch (g_icameraMode ){ 
    case 1: // internal 
		D3DXMatrixTransformation(&TransformMatrixSB, 
			                     &ScalingCentreSB, 
								 &ScalingRotationSB, 
								 &ScalingSB, 
								 &RotationCentreSB,
								 &RotationSB, 
								  &vPos); //&TranslateSB);
								 
        break;
    case 2: // external 
   	    D3DXMatrixTransformation(&TransformMatrixSB, 
			                     &ScalingCentreSB, 
								 &ScalingRotationSB, 
								 &ScalingSB, 
								 &RotationCentreSB,
								 &RotationSB, 
								 &TranslateSB);; 
								 
      break;
	 }


	m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrixSB);
	// Scaling also scales the normals in a mesh - so, tell Direct3D
	// to re-compute normals as rendering take splace - This takes
	// time however!
    // Render the skybox
    m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
	m_pSkyBox.Render(m_pd3dDevice); // render mesh 
	m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 

	//========================================================================================== SPACE STATION
		// SPACE STATION SUPPLY AND REPAIR
		//--------------------------------------------------------------------------------------------------------
		// Desc - The space station supply and Repair is located at the origin 
		// it is located in the centre of an astroid field for camouflage 
	    //  after the spacecraft made the jump from hyperspace it need vital supplies
	    // but has to make it through the astroid field and then on to the Alien city 
		//========================================================================================================
		D3DXMATRIX TransformMatrix2;
		g_RotateAngleX2 = 0;
		g_RotateAngleY2 = 0;
		g_RotateAngleZ2 = 3.141f; // 180 degree position
		//------------------------------------
		D3DXQUATERNION Rotation2, ScalingRotation2;
		D3DXQuaternionRotationYawPitchRoll(&Rotation2,
			                               g_RotateAngleX2, 
										   g_RotateAngleY2, g_RotateAngleZ2);
		D3DXQuaternionRotationYawPitchRoll(&ScalingRotation2, 0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 ScalingCentre2(0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 RotationCentre2(0.0f, 0.0f, 0.0f);
        // POSITION OF THE SPACE STATION SUPPLY AND REPAIR    
		D3DXVECTOR3 Translate2(0.0f  , 0.0f, 0.0f);
		D3DXVECTOR3 Scaling2(2.5, 2.5, 2.5); // scale
		D3DXMatrixTransformation(&TransformMatrix2, 
			                     &ScalingCentre2, 
								 &ScalingRotation2, 
								 &Scaling2, 
								 &RotationCentre2,
								 &Rotation2, 
								 &Translate2);
		m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrix2);

		// Scaling also scales the normals in a mesh - so, tell Direct3D
		// to re-compute normals as rendering take splace - This takes
		// time however!
		m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
		g_SupplyRepair.Render(m_pd3dDevice); // render mesh 
		m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 

	   
    //====================================================================< SPACECRAFT WEAPON = MISSILE >
    // MISSILE 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The missile is shot from the space craft possition   
	//        in the look at direction 
	//========================================================================================================
	 D3DXMATRIX TransformMatrixM;
	 //------------------------------------
 	D3DXQUATERNION RotationM, ScalingRotationM;
	D3DXQuaternionRotationYawPitchRoll(&RotationM,0,0,0);
	D3DXQuaternionRotationYawPitchRoll(&ScalingRotationM, 0.0f, 0.0f, 0.0f);
	//----------------------------------------------------------------------
	D3DXVECTOR3 ScalingCentreM(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 RotationCentreM(0.0f, 0.0f, 0.0f);
    D3DXVECTOR3 TranslateM(0.0f  , 0.0f, 0.0f);

//=====================================================< FIRE THE BLASTER LASER >
	//D3DXVECTOR3  mPos( 0,0,0 );  // sample the spacecraft player position
    //D3DXVECTOR3 mLook( 0,0,0 ); // sample the spacecraft player look at 

    if (m_bFire) // fire the laser cannon 
	{ 
 	  //----------------------------< SAMPLE THE POSITION OF THE > 
	  if (m_bSampleSCState) {      // sample the position of the space craft
        //--------------------------------- update the spacecraft matrix
	    m_Missile.m_matLocal._11 = vRight.x; 
	    m_Missile.m_matLocal._12 = vRight.y; 
	    m_Missile.m_matLocal._13 = vRight.z;
        //---------------------------------< Upward direction of spacecraft>
	    m_Missile.m_matLocal._21 = vUp.x; 
	    m_Missile.m_matLocal._22 = vUp.y; 
	    m_Missile.m_matLocal._23 = vUp.z;
	    //-------------------------------- < Looking forward facing >
	    m_Missile.m_matLocal._31 = vLook.x; 
	    m_Missile.m_matLocal._32 = vLook.y; 
	    m_Missile.m_matLocal._33 = vLook.z;
	    //-------------------------------- < POSITION xyz >
	    m_Missile.m_matLocal._41 = vPos.x;
	    m_Missile.m_matLocal._42 = vPos.y;
	    m_Missile.m_matLocal._43 = vPos.z;
        // Development
        m_bSampleSCState = false; // switch off sample until fire complete
	  }   
	  //------------------------------- < POSITION xyz >
	  if (m < 40) {
        m += 1;
		//---------
		m_Missile.m_matLocal._41 += (m*m) * 0.1f * -m_Missile.m_matLocal._31;
	    m_Missile.m_matLocal._42 += (m*m) * 0.1f * -m_Missile.m_matLocal._32;
	    m_Missile.m_matLocal._43 += (m*m) * 0.1f * -m_Missile.m_matLocal._33 ;
	    //-------------------------------------------------------------
        m_pd3dDevice->SetTransform( D3DTS_WORLD , &m_Missile.m_matLocal ); // lock cockpit to spacecraft    
        //--------------------------------------------------------------< RENDER MISSILE>
		m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );    
        // RENDER  Draw missile
        m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
        m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
        //--------------------------------------------------------------
	    m_Missile.Render(m_pd3dDevice); // render mesh 
    
	  } else {
	    m = 0;
	    m_bFire =false;
		m_bSampleSCState = true; // switch on ready for sample state of spacecraft 
	  }
	}  // end fire laser canon weapon
	//=====================================================< FIRE THE BLASTER LASER >
	
  
    //====================================================================< SPACECRAFT ENGINE = MISSILE >
    // ENGINES 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The missile is shot from the space craft possition   
	//        in the look at direction 
	//========================================================================================================
    //--------------------------------------------------------------< RENDER ENGINE>
    // RENDER  Draw missile
    m_pd3dDevice->SetTransform( D3DTS_WORLD , &g_MeshSC15.m_matLocal ); // lock cockpit to spacecraft
    m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );
    m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
    m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
    //---------------------------------------------< Rener the spacecraft >
    m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
	m_Engine1.Render(m_pd3dDevice); // render mesh 
	m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 
	m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );
 //--------------------------------------------<Switch VIEWS COCKPIT / REMOTE>
	 switch (g_icameraMode ){
	 case 1:

		//==================================================================< COCKPIT >
		// The section draws the cockpit bit map in the screen
		//-------------------------------------------------------
	    // Enable alpha blending so we can use transparent textures
        m_pd3dDevice->SetRenderState(D3DRS_ALPHABLENDENABLE, TRUE); // on to display the Cockpit blend
        m_pd3dDevice->SetTransform(D3DTS_WORLD , &g_MeshSC15.m_matLocal  ); // lock cockpit to spacecraft
		// Select the texture, and initialise the texture stage state...
		m_pd3dDevice -> SetTexture(0, g_pCockpit_Forward);
        //---------------------------------------------------------------<SETRENDER>
        // Enable the Z buffer, since we're dealing with 3D geometry.
        m_pd3dDevice -> SetRenderState(D3DRS_ZENABLE, D3DZB_TRUE);
        // Turn on culling. Render only faces that are pointing towards the viewport.
        m_pd3dDevice -> SetRenderState(D3DRS_CULLMODE, D3DCULL_NONE ); 
        //Set how the texture should be blended (use alpha)
        m_pd3dDevice->SetRenderState(D3DRS_SRCBLEND, D3DBLEND_SRCALPHA);
        m_pd3dDevice->SetRenderState(D3DRS_DESTBLEND, D3DBLEND_INVSRCALPHA);
        //------------------------------------------------------------------<SETTEXTURE>
        m_pd3dDevice -> SetTextureStageState(0, D3DTSS_COLORARG1, D3DTA_TEXTURE);
        m_pd3dDevice -> SetTextureStageState(0, D3DTSS_COLOROP, D3DTOP_SELECTARG1);
        //----------------------------------------------------------------
		// Render the contents of the vertex buffer.
        m_pd3dDevice -> SetStreamSource(0, g_pVertexBuffer, 0, sizeof(CUSTOMVERTEX_CPIT));
        m_pd3dDevice -> SetFVF(D3DFVF_CUSTOMVERTEX_CPIT);
        m_pd3dDevice -> DrawPrimitive(D3DPT_TRIANGLELIST, 0, 2);
		m_pd3dDevice -> SetRenderState(D3DRS_ALPHABLENDENABLE, FALSE); // off not display the Cockpit blend
        //==================================================================< COCKPIT >
        m_pd3dDevice -> SetTransform(D3DTS_VIEW, &V  );       // cockpit view

            break;
     case 2 : // external view 
           //=============================================================< CAMERA EXTRENAL POSITION  > 
		   D3DXVECTOR3 vCamera;  // external camera position and view 
                 switch (m_CameraExPosition ){
	       case 1:
				  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -40.0f;
			      break;
           case 2:
			   	  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -120.0f;
			      break;
           case 3:
			   	  vCamera.x = 300.0f;
                  vCamera.y = 200.0f;
                  vCamera.z = -200.0f;
			      break;
           case 4:
			   	  vCamera.x = 50.0f;
                  vCamera.y = 5.0f;
                  vCamera.z = -500.0f;
			      break;
           case 5:
			   	  vCamera.x = 50.0f;
                  vCamera.y = 10.0f;
                  vCamera.z = 1200.0f;
			      break;
           
           }

		  
           D3DXVECTOR3 vUpVector(0.0f, 1.0f, 0.0f);
           D3DXMATRIX matView;
           D3DXMatrixLookAtLH( &matView, &vCamera, &vPos, &vUpVector);
           //-------------------------------------------------------------< EXTERNAL CAMERA POSITION  > 
   	       D3DXMatrixScaling( &matScale, 0.1f, 0.1f, 0.1f );  // spacecraft scale  
           D3DXMatrixMultiply( &g_MeshSC15.m_matLocal, &matScale,  &g_MeshSC15.m_matLocal );
	       m_pd3dDevice -> SetTransform( D3DTS_WORLD, &g_MeshSC15.m_matLocal  );
		   //---------------------------------------------< Rener the spacecraft >
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
		   g_MeshSC15.Render(m_pd3dDevice);   // render mesh
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE);
           //---------------------------------------------< view from a satalite camera >
		   m_pd3dDevice -> SetTransform(D3DTS_VIEW, &matView); // satelite view
		   break;
		
	 } // switch camera views


/*
	//=======================================================================< PARTICLE SYSTEM >  
     m_pd3dDevice->SetRenderState( D3DRS_ZWRITEENABLE, TRUE );    // speed
	 m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );
	// Determine emitter position
    //D3DXVECTOR3 vEmitterPostion( vPos.x,vPos.y,vPos.z);
     
	D3DXVECTOR3 vEmitterPostion(0.0f, 0.0f, 0.0f);

    //if( m_bAnimateEmitter )
       //vEmitterPostion = D3DXVECTOR3( 3*sinf(m_fTime*2), 0.0f, 3*cosf(m_fTime*2) );
    // Update particle system
    m_pParticleSystem->Update( m_fTime, m_dwNumParticlesToEmit,
                               m_clrColor[m_dwParticleColor],
                               m_clrColorFade[m_dwParticleColor], 80.0f,
                               vEmitterPostion );
    //------------------------------------------------------------------
	//RENDER  Draw particles
    m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );
    m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
    m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
    //--------------------------------------------------------------
    m_pd3dDevice->SetTexture(0, m_pParticleTexture );
    //m_pParticleSystem->Render( m_pd3dDevice );  
    m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );
	
   //=============================================================< PARTICLE SYSTEM > 
*/	
	 //----------------------------------------------------<PROJECTION MATRIX VIEW>
    D3DXMATRIX matProj;
	float fscnWidth  = 1024.0f;
	float fscnHeight = 768.0f;
	float fscnRatio = (fscnWidth / fscnHeight);

    D3DXMatrixPerspectiveFovLH( &matProj, 
		                       D3DX_PI * 0.25f, 
							   fscnRatio, 
							   1.0f, 
							   9000.0f);
    m_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);
//=================================< SPACE CRAFT LOCATTION DATA - DEVELOPMENT >
/*
		// Display the instructions to the user...
		g_Arial_10_Bold_Font -> DrawText(10, 0, D3DCOLOR_ARGB(255, 0, 255, 255), _T("GAME ASSIGENMENT - SPACE CRAFT MOEVEMENT"));
		g_Arial_10_Bold_Font -> DrawText(10, 160, D3DCOLOR_ARGB(255, 0, 255, 255), _T("SPACE - Reset all values"));

		// Now display the contents of the global variables...
		// For each variable, turn it into a string, then render it.

		// Display some labels first...
		g_Arial_10_Bold_Font -> DrawText(0, 20, D3DCOLOR_ARGB(255, 255, 255, 255), _T("   X rot = "));
		g_Arial_10_Bold_Font -> DrawText(0, 40, D3DCOLOR_ARGB(255, 255, 255, 255), _T("   Y rot = "));
		g_Arial_10_Bold_Font -> DrawText(0, 60, D3DCOLOR_ARGB(255, 255, 255, 255), _T("   Z rot = "));
		//-----------------------------------------------------------------------------------------
		g_Arial_10_Bold_Font -> DrawText(0, 80, D3DCOLOR_ARGB(255, 0, 255, 255), _T("  vPos.x = "));
		g_Arial_10_Bold_Font -> DrawText(0,100, D3DCOLOR_ARGB(255, 0, 255, 255), _T("  vPos.y = "));
		g_Arial_10_Bold_Font -> DrawText(0,120, D3DCOLOR_ARGB(255, 0, 255, 255), _T("  vPos.z = "));
        //-----------------------------------------------------------------------------------------
        g_Arial_10_Bold_Font -> DrawText(0,140, D3DCOLOR_ARGB(255, 200, 200, 200), _T("elps time= ")); 
		char str[20];
		int sig = 4;

		// Convert the floating points to strings in order to render them...
		gcvt((double)g_RotateSpeedX, sig, str);
		g_Arial_10_Bold_Font -> DrawText(150, 20, D3DCOLOR_ARGB(255, 255, 255, 155), _T(str));
		gcvt((double)g_RotateSpeedY, sig, str);
		g_Arial_10_Bold_Font -> DrawText(150, 40, D3DCOLOR_ARGB(255, 255, 255, 155), _T(str));
		gcvt((double)g_RotateSpeedZ, sig, str);
		g_Arial_10_Bold_Font -> DrawText(150, 60, D3DCOLOR_ARGB(255, 255, 255, 155), _T(str));
		//------------------------------------------------------------------------------------
		gcvt((double) vPos.x , sig, str);
		g_Arial_10_Bold_Font -> DrawText(150, 80, D3DCOLOR_ARGB(255, 0, 255, 255), _T(str));
		gcvt((double) vPos.y , sig, str);
		g_Arial_10_Bold_Font -> DrawText(150,100, D3DCOLOR_ARGB(255, 0, 255, 255), _T(str));
		gcvt((double) vPos.z, sig, str);
		g_Arial_10_Bold_Font -> DrawText(150,120, D3DCOLOR_ARGB(255, 0, 255, 255), _T(str));
        //------------------------------------------------------------------------------------
	    gcvt((double) m_fTime, sig, str);
		g_Arial_10_Bold_Font -> DrawText(150,140, D3DCOLOR_ARGB(255, 200, 200, 200), _T(str));
        //============================================================< LOCATION SPACECRAFT DATA >
  */       
        //======================================================================================= 
        // End the scene.
        m_pd3dDevice -> EndScene();
    }
    // Present the backbuffer to the display.
    m_pd3dDevice -> Present(NULL, NULL, NULL, NULL);
}

//==============================================================================< ALIEN CITY >
// Render the Alien City scene.
//------------------------------------------------
// Space environment to test space craft controls
// Alien City and Dragons
//============================================================================================
void RenderAlienCity() // PLAY GAME
{
  D3DXMATRIX     TransformMatrix;

  ddPysBoundBox3 m_BoundMissle;

  // Missle bounding box	
  m_BoundMissle.m_fBox[0][0] = -1.0f;
  m_BoundMissle.m_fBox[0][1] = 1.0f;
  m_BoundMissle.m_fBox[1][0] = -1.0f;
  m_BoundMissle.m_fBox[1][1] = 1.0f;
  m_BoundMissle.m_fBox[2][0] = -1.0f;
  m_BoundMissle.m_fBox[2][1] = 1.0f;


  // Clear the backbuffer .
  m_pd3dDevice -> Clear(0, NULL, D3DCLEAR_TARGET | D3DCLEAR_ZBUFFER, D3DCOLOR_XRGB(0, 0, 0), 1.0f, 0);
  // Begin the scene
  if (SUCCEEDED(m_pd3dDevice -> BeginScene()))
  {

	//----------------------------------------------------<PROJECTION MATRIX VIEW>
    D3DXMATRIX matProj;
	float fscnWidth  = 1024.0f;
	float fscnHeight = 768.0f;
	float fscnRatio = (fscnWidth / fscnHeight);

    D3DXMatrixPerspectiveFovLH( &matProj, 
		                       D3DX_PI * 0.25f, 
							   fscnRatio, 
							   1.0f, 
							   5000.0f);
    m_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);



    //========================================================================================== SPACE STATION
	// STACE CRAFT 15
	//--------------------------------------------------------------------------------------------------------
	// Desc - The space craft moves arouns space and is followed by the camera 
	// The space craft should be abble to dock with the space station 
	// Docking sequence fly in to the slot and the run an avi docking sequence
	//========================================================================================================
	D3DXVECTOR3 vRight, vUp, vLook, vPos;
    FLOAT fRoll, fPitch, fYaw ,fspeed,fspeedV,fspeedH;
	fRoll = fPitch = fYaw = 0.0f;
    //------------------------------------------- 
	fPitch  = g_RotateSpeedX;    
	fYaw    = g_RotateSpeedY;    
    fRoll   =  g_RotateSpeedZ;   
	//------------------------
	fspeed  = g_ThePlayer.g_Speed;
    fspeedV = g_ThePlayer.g_SpeedV;
    fspeedH = g_ThePlayer.g_SpeedH;
	 //----------------------------------------------------------
    D3DXMATRIX   matScale;
	//========================================================
	// SPACECRAFT 15
	//========================================================
	//------------------------------------------
	vRight.x = g_MeshSC15.m_matLocal._11; 
	vRight.y = g_MeshSC15.m_matLocal._12; 
	vRight.z = g_MeshSC15.m_matLocal._13;
	//---------------------------------
	vUp.x    = g_MeshSC15.m_matLocal._21;
	vUp.y    = g_MeshSC15.m_matLocal._22;
	vUp.z    = g_MeshSC15.m_matLocal._23;
	//----------------------------------
	vLook.x  = g_MeshSC15.m_matLocal._31;
	vLook.y  = g_MeshSC15.m_matLocal._32;
	vLook.z  = g_MeshSC15.m_matLocal._33;
	//---------------------------------
	vPos.x   = g_MeshSC15.m_matLocal._41;
	vPos.y   = g_MeshSC15.m_matLocal._42;
	vPos.z   = g_MeshSC15.m_matLocal._43;
	//========================================
	// recalibration after rotations 
    D3DXVec3Normalize(&vLook, &vLook);
	D3DXVec3Cross(&vRight, &vUp, &vLook);  
    D3DXVec3Normalize(&vRight, &vRight);
	D3DXVec3Cross(&vUp, &vLook, &vRight); 
    D3DXVec3Normalize(&vUp, &vUp);
	//---------------------------------------------<Input Data>
    // Matrices for pitch, yaw and roll
	D3DXMATRIX matPitch, matYaw, matRoll , matPos;
	//
	D3DXMatrixRotationAxis(&matPitch, &vRight, fPitch );
	D3DXMatrixRotationAxis(&matYaw, &vUp, fYaw ); 
    D3DXMatrixRotationAxis(&matRoll, &vLook, fRoll);
	//----------------------------------------------------<Lateral position>
	// rotate the LOOK & RIGHT Vectors about the UP Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matYaw); 
	D3DXVec3TransformCoord(&vRight, &vRight, &matYaw); 
	// rotate the LOOK & UP Vectors about the RIGHT Vector
	D3DXVec3TransformCoord(&vLook, &vLook, &matPitch); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matPitch); 
	// rotate the RIGHT & UP Vectors about the LOOK Vector
	D3DXVec3TransformCoord(&vRight, &vRight, &matRoll); 
	D3DXVec3TransformCoord(&vUp, &vUp, &matRoll); 
    //
    //================================================= velocity and position update
	vPos += fspeed  * vLook;  // THRUST
	//vPos += fspeedV * vUp;    // VERTICAL LIFT ASCENT / DECENT Rocket Motors 
    //vPos += fspeedH * vRight; // HORIZONTAL Lateral Rocket Motors 

	



    //================================================< PILOT COCKPIT CAMERA VIEW >
	// important need to be here to keep in syncronisation with the craft movements
    D3DXMATRIX V;
 	PilotCam.pitch(fPitch);
    PilotCam.roll(fRoll);
    PilotCam.yaw(fYaw);
    //---------------------------
    PilotCam.setPosition(&vPos); // spacecraft position
    PilotCam.getViewMatrix(&V);
	//================================================< PILOT COCKPIT CAMERA VIEW >
    //------------------------------------------------- update the spacecraft matrix
	g_MeshSC15.m_matLocal._11 = vRight.x; 
	g_MeshSC15.m_matLocal._12 = vRight.y; 
	g_MeshSC15.m_matLocal._13 = vRight.z;
    //---------------------------------< Upward direction of spacecraft>
	g_MeshSC15.m_matLocal._21 = vUp.x; 
	g_MeshSC15.m_matLocal._22 = vUp.y; 
	g_MeshSC15.m_matLocal._23 = vUp.z;
	//-------------------------------- < Looking forward facing >
	g_MeshSC15.m_matLocal._31 = vLook.x; 
	g_MeshSC15.m_matLocal._32 = vLook.y; 
	g_MeshSC15.m_matLocal._33 = vLook.z;
	//------------------------------- < POSITION xyz >
	g_MeshSC15.m_matLocal._41 = vPos.x;
	g_MeshSC15.m_matLocal._42 = vPos.y;
	g_MeshSC15.m_matLocal._43 = vPos.z;

	g_ThePlayer.g_sc_posX = vPos.x;
	g_ThePlayer.g_sc_posY = vPos.y;
	g_ThePlayer.g_sc_posZ = vPos.z;
	//---------------------------------------------------------------------------
	//--------------------------------------------------------<REMOTE CAMERA VIEW>
    //========================================================================================== SPACE STATION
    // SKYBOX 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The sky box is the space environment stars and galaxy in the  
	//        form the background from the following book
	//        special effects Game programming with direct X
	//        ISBN 1-931841- 06-03
	//========================================================================================================
	 D3DXMATRIX TransformMatrixSB;
	 //------------------------------------
	D3DXQUATERNION RotationSB, ScalingRotationSB;
	D3DXQuaternionRotationYawPitchRoll(&RotationSB,0,0,0);
	D3DXQuaternionRotationYawPitchRoll(&ScalingRotationSB, 0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 ScalingCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 RotationCentreSB(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 TranslateSB(0.0f  , 0.0f, 0.0f);
	D3DXVECTOR3 ScalingSB(500.0f, 500.0f, 500.0f); // scale
	//------------------------------------------------------
	   	    D3DXMatrixTransformation(&TransformMatrixSB, 
			                     &ScalingCentreSB, 
								 &ScalingRotationSB, 
								 &ScalingSB, 
								 &RotationCentreSB,
								 &RotationSB, 
								 &TranslateSB);

	m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrixSB);
	// Scaling also scales the normals in a mesh - so, tell Direct3D
	// to re-compute normals as rendering take splace - This takes
	// time however!
    // Render the skybox
    m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
	m_pSkyBox.Render(m_pd3dDevice); // render mesh 
	m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 

	    //========================================================================================== SPACE STATION
		// ALIEN CITY 
		//--------------------------------------------------------------------------------------------------------
		// Desc - The space station is located at the origin and spins around the z-axis
		// the space station can provide fuel and repairs and supplies 
		//========================================================================================================
		D3DXMATRIX TransformMatrix2;
		g_RotateAngleX2 = 0;
		g_RotateAngleY2 = 0;
		g_RotateAngleZ2 = 0; // 3.141; // 180 degree position
		//------------------------------------
		D3DXQUATERNION Rotation2, ScalingRotation2;
		D3DXQuaternionRotationYawPitchRoll(&Rotation2,
			                               g_RotateAngleX2, 
										   g_RotateAngleY2, g_RotateAngleZ2);
		D3DXQuaternionRotationYawPitchRoll(&ScalingRotation2, 0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 ScalingCentre2(0.0f, 0.0f, 0.0f);
		D3DXVECTOR3 RotationCentre2(0.0f, 0.0f, 0.0f);
        // POSITION OF THE ALIEN CITY AT ORIGIN    
		D3DXVECTOR3 Translate2(0.0f  , 0.0f, 0.0f);
		D3DXVECTOR3 Scaling2(1.0f, 1.0f, 1.0f); // scale
		D3DXMatrixTransformation(&TransformMatrix2, 
			                     &ScalingCentre2, 
								 &ScalingRotation2, 
								 &Scaling2, 
								 &RotationCentre2,
								 &Rotation2, 
								 &Translate2);
		m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TransformMatrix2);

		// Scaling also scales the normals in a mesh - so, tell Direct3D
		// to re-compute normals as rendering take splace - This takes
		// time however!
		
		//m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
		m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 
		m_pd3dDevice -> SetRenderState(D3DRS_LIGHTING, TRUE);
		
		//ddEDIT
		if(g_icameraMode == 1)
			m_pd3dDevice->SetRenderState(D3DRS_CULLMODE, D3DCULL_CW);
		g_TheCity.Render();
		m_pd3dDevice -> SetRenderState(D3DRS_CULLMODE, D3DCULL_NONE );

		for(int n = 0; n < 4; n++) 
		{
			g_TheDragons[n].Update();
			g_TheDragons[n].Render();
			g_TheDragons[n].CheckIfDie(&g_ThePlayer.boundPlayer);	// Crash into craft
			//g_TheDragons[n].CheckIfDie(&  );					// Hit with weapon
		}
		////////////


		m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 


		// ddEDIT		
		//  Update OO player coordenetes (bounding box check needs them!)
		D3DXVECTOR3 vTemp;

		PilotCam.walk(5.0f);
		PilotCam.getPosition(&vTemp);
		PilotCam.walk(-5.0f);



		

		////////////////
		

    //====================================================================< SPACECRAFT WEAPON = MISSILE >
    // MISSILE 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The missile is shot from the space craft possition   
	//        in the look at direction 
	//========================================================================================================
	 D3DXMATRIX TransformMatrixM;
	 //------------------------------------
 	D3DXQUATERNION RotationM, ScalingRotationM;
	D3DXQuaternionRotationYawPitchRoll(&RotationM,0,0,0);
	D3DXQuaternionRotationYawPitchRoll(&ScalingRotationM, 0.0f, 0.0f, 0.0f);
	//----------------------------------------------------------------------
	D3DXVECTOR3 ScalingCentreM(0.0f, 0.0f, 0.0f);
	D3DXVECTOR3 RotationCentreM(0.0f, 0.0f, 0.0f);
    D3DXVECTOR3 TranslateM(0.0f  , 0.0f, 0.0f);


    //=====================================================< FIRE THE BLASTER LASER >
	//D3DXVECTOR3  mPos( 0,0,0 );  // sample the spacecraft player position
    //D3DXVECTOR3 mLook( 0,0,0 ); // sample the spacecraft player look at 

    if (m_bFire) // fire the laser cannon 
	{ 
 	  //----------------------------< SAMPLE THE POSITION OF THE > 
	  if (m_bSampleSCState) {      // sample the position of the space craft
        //--------------------------------- update the spacecraft matrix
	    m_Missile.m_matLocal._11 = vRight.x; 
	    m_Missile.m_matLocal._12 = vRight.y; 
	    m_Missile.m_matLocal._13 = vRight.z;
        //---------------------------------< Upward direction of spacecraft>
	    m_Missile.m_matLocal._21 = vUp.x; 
	    m_Missile.m_matLocal._22 = vUp.y; 
	    m_Missile.m_matLocal._23 = vUp.z;
	    //-------------------------------- < Looking forward facing >
	    m_Missile.m_matLocal._31 = vLook.x; 
	    m_Missile.m_matLocal._32 = vLook.y; 
	    m_Missile.m_matLocal._33 = vLook.z;
	    //-------------------------------- < POSITION xyz >
	    m_Missile.m_matLocal._41 = vPos.x;
	    m_Missile.m_matLocal._42 = vPos.y;
	    m_Missile.m_matLocal._43 = vPos.z;
        // Development
        m_bSampleSCState = false; // switch off sample until fire complete
	  }   
	  //------------------------------- < POSITION xyz >
	  if (m < 40) {
        m += 1;
		//---------
		m_Missile.m_matLocal._41 += (m*m) * 0.1f * -m_Missile.m_matLocal._31;
	    m_Missile.m_matLocal._42 += (m*m) * 0.1f * -m_Missile.m_matLocal._32;
	    m_Missile.m_matLocal._43 += (m*m) * 0.1f * -m_Missile.m_matLocal._33 ;

		// Check if hits a dragon
		m_BoundMissle.Translate( m_Missile.m_matLocal._41, m_Missile.m_matLocal._42, m_Missile.m_matLocal._43);
		for(int n = 0; n < 4; n++) 
		{
			g_TheDragons[n].CheckIfDie(&m_BoundMissle);					
		}

		// Missle hit the building?
		if(g_TheCity.CheckHit(&m_BoundMissle))
		{
			// Stop missle
			m = 50;
			m_soundObject.SetPosition(0,0,1); 
			m_soundObject.PlaySegment(9);   // Bullet hitting building

		}


		m_BoundMissle.Translate( -m_Missile.m_matLocal._41, -m_Missile.m_matLocal._42, -m_Missile.m_matLocal._43);


	    //-------------------------------------------------------------
        m_pd3dDevice->SetTransform( D3DTS_WORLD , &m_Missile.m_matLocal ); // lock cockpit to spacecraft    
        //--------------------------------------------------------------< RENDER MISSILE>
		m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );    
        // RENDER  Draw missile
        m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
        m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
           
        //--------------------------------------------------------------
	    m_Missile.Render(m_pd3dDevice); // render mesh 
		m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE ); 
	  } else {
	    m = 0;
	    m_bFire =false;
		m_bSampleSCState = true; // switch on ready for sample state of spacecraft 
	  }
	}  // end fire laser canon weapon
	//=====================================================< FIRE THE BLASTER LASER >
	


 
 //--------------------------------------------<Switch VIEWS COCKPIT / REMOTE>
	 switch (g_icameraMode ){
	 case 1:


		//==================================================================< COCKPIT >
		// The section draws the cockpit bit map in the screen
		//-------------------------------------------------------
	    // Enable alpha blending so we can use transparent textures
		m_pd3dDevice -> SetRenderState(D3DRS_ZENABLE, D3DZB_FALSE);
        m_pd3dDevice->SetRenderState(D3DRS_ALPHABLENDENABLE, TRUE); // on to display the Cockpit blend
        m_pd3dDevice->SetTransform(D3DTS_WORLD , &g_MeshSC15.m_matLocal  ); // lock cockpit to spacecraft   
		// Select the texture, and initialise the texture stage state...
		m_pd3dDevice -> SetTexture(0, g_pCockpit_Forward);
        //---------------------------------------------------------------<SETRENDER>
        //Set how the texture should be blended (use alpha)
        m_pd3dDevice->SetRenderState(D3DRS_SRCBLEND, D3DBLEND_SRCALPHA);
        m_pd3dDevice->SetRenderState(D3DRS_DESTBLEND, D3DBLEND_INVSRCALPHA);
		//------------------------------------------------------------------<SETTEXTURE>
		// Render the contents of the vertex buffer.
        m_pd3dDevice -> SetStreamSource(0, g_pVertexBuffer, 0, sizeof(CUSTOMVERTEX_CPIT));
        m_pd3dDevice -> SetFVF(D3DFVF_CUSTOMVERTEX_CPIT);
        m_pd3dDevice -> DrawPrimitive(D3DPT_TRIANGLELIST, 0, 2);
		m_pd3dDevice -> SetRenderState(D3DRS_ALPHABLENDENABLE, FALSE); // off not display the Cockpit blend
		m_pd3dDevice -> SetRenderState(D3DRS_ZENABLE, D3DZB_TRUE);
        //==================================================================< COCKPIT >

        m_pd3dDevice -> SetTransform(D3DTS_VIEW, &V  );       // cockpit view

            break;
     case 2 : // external view 
           //=============================================================< CAMERA EXTRENAL POSITION  > 
		   D3DXVECTOR3 vCamera;  // external camera position and view 
           switch (m_CameraExPosition ){
	       case 1:
				  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -40.0f;
			      break;
           case 2:
			   	  vCamera.x = 20.0f;
                  vCamera.y = 2.0f;
                  vCamera.z = -120.0f;
			      break;
           case 3:
			   	  vCamera.x = 300.0f;
                  vCamera.y = 200.0f;
                  vCamera.z = -200.0f;
			      break;
           case 4:
			   	  vCamera.x = 50.0f;
                  vCamera.y = 5.0f;
                  vCamera.z = -500.0f;
			      break;
           case 5:
			   	  vCamera.x = 50.0f;
                  vCamera.y = 10.0f;
                  vCamera.z = 1200.0f;
			      break;
           
           
           }

           D3DXVECTOR3 vUpVector(0.0f, 1.0f, 0.0f);
           D3DXMATRIX matView;
           D3DXMatrixLookAtLH( &matView, &vCamera, &vPos, &vUpVector);
          
		   
		   //-------------------------------------------------------------< EXTERNAL CAMERA POSITION  > 
   	       D3DXMatrixScaling( &matScale, 0.04f, 0.04f, 0.04f );  // spacecraft scale  
           D3DXMatrixMultiply( &g_MeshSC15.m_matLocal, &matScale,  &g_MeshSC15.m_matLocal );
	       m_pd3dDevice -> SetTransform( D3DTS_WORLD, &g_MeshSC15.m_matLocal  );
		   //---------------------------------------------< Rener the spacecraft >
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
		   g_MeshSC15.Render(m_pd3dDevice);   // render mesh
           m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE);


  
    //====================================================================< SPACECRAFT ENGINE = MISSILE >
    // ENGINES 
	//--------------------------------------------------------------------------------------------------------
	// Desc - The missile is shot from the space craft possition   
	//        in the look at direction 
	//========================================================================================================
    //--------------------------------------------------------------< RENDER ENGINE>
    // RENDER  Draw missile
    m_pd3dDevice->SetTransform( D3DTS_WORLD , &g_MeshSC15.m_matLocal ); // lock cockpit to spacecraft
    m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, TRUE );
    m_pd3dDevice->SetRenderState( D3DRS_SRCBLEND, D3DBLEND_ONE );  // rockect flame
    m_pd3dDevice->SetRenderState( D3DRS_DESTBLEND, D3DBLEND_ONE ); //  rocket flame
    //---------------------------------------------< Rener the spacecraft >
    m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, TRUE); 
	m_Engine1.Render(m_pd3dDevice); // render mesh 
	m_pd3dDevice -> SetRenderState(D3DRS_NORMALIZENORMALS, FALSE); 
	m_pd3dDevice->SetRenderState( D3DRS_ALPHABLENDENABLE, FALSE );






           //---------------------------------------------< view from a satalite camera >
		   m_pd3dDevice -> SetTransform(D3DTS_VIEW, &matView); // satelite view
		   break;
		
	 } // switch camera views


	 
//=================================< SPACE CRAFT LOCATTION DATA - DEVELOPMENT >


		// Now display the contents of the global variables...
		// For each variable, turn it into a string, then render it.

		// Display some labels first...
		char str[20];
		int sig = 4;

        //-----------------------------------------------------------------------------------------
		if (g_icameraMode == 1) // cockpit 
		{
			g_Arial_20_Bold_Font -> DrawText(440,650, D3DCOLOR_ARGB(255, 0, 200, 0), _T("Damage : ")); 
			g_Arial_20_Bold_Font -> DrawText(440,670, D3DCOLOR_ARGB(255, 0, 200, 0), _T("Fuel   : "));
			g_Arial_20_Bold_Font -> DrawText(440,690, D3DCOLOR_ARGB(255, 0, 200, 0), _T("Speed  : ")); 
			g_Arial_20_Bold_Font -> DrawText(440,710, D3DCOLOR_ARGB(255, 200, 0, 0), _T("Dragons: "));
			// Convert the floating points to strings in order to render them...
			//------------------------------------------------------------------------------------
			gcvt((double) g_ThePlayer.m_iHealth, sig, str);
			g_Arial_20_Bold_Font -> DrawText(530,650, D3DCOLOR_ARGB(255, 0, 255, 0), _T(str));
			gcvt((double) (-(m_fTime - 500.0f)), sig, str);
			g_Arial_20_Bold_Font -> DrawText(530,670, D3DCOLOR_ARGB(255, 0, 255, 0), _T(str));
			gcvt((double) ( -(fspeed*1000.0f) ), sig, str);
			g_Arial_20_Bold_Font -> DrawText(530,690, D3DCOLOR_ARGB(255, 0, 255, 0), _T(str));
			gcvt((double) m_TotDragon, sig, str);
			g_Arial_20_Bold_Font -> DrawText(530,710, D3DCOLOR_ARGB(255, 255, 0, 0), _T(str));
		}
        //------------------------------------------------------------------------------------

		if(m_fTime < 70.0f)
		{
			g_Arial_20_Bold_Font -> DrawText(420, 160, D3DCOLOR_ARGB(255, 255, 255, 0), _T("Javid Mahdavi"));
			g_Arial_10_Bold_Font -> DrawText(260, 180, D3DCOLOR_ARGB(255, 220, 220, 0), _T("Programming / Quality Control / Testing / Story Development"));
		}

		g_ThePlayer.CheckIfDie();

		// Win -- all dragon are dead?
		if(m_TotDragon <= 0)
		{
			m_soundObject.SetRepeatSegmentTF(0,false); // loop the background music 
			m_soundObject.StopSegment(0);             // backgraound music
            m_soundObject.PlaySegment(10);             // backgraound music

			m_nextState = GAME_WIN_STATE;
		}

		// Lose -- Health < 0
		if(g_ThePlayer.m_iHealth <= 0)
		{
			m_soundObject.SetRepeatSegmentTF(0,false); // loop the background music 
			m_soundObject.StopSegment(0);             // backgraound music
            m_soundObject.PlaySegment(11);             // backgraound music
		
			m_nextState = GAME_LOST_STATE;
		}

		// Lose -- Time/Fuel < 0
		if(  (-(m_fTime - 500.0f)) <= 0)
		{
			m_soundObject.SetRepeatSegmentTF(0,false); // loop the background music 
			m_soundObject.StopSegment(0);             // backgraound music
            m_soundObject.PlaySegment(11);             // backgraound music

			m_nextState = GAME_LOST_STATE;		
		}
        // End the scene.
		
        m_pd3dDevice -> EndScene();
    }
    // Present the backbuffer to the display.
    m_pd3dDevice -> Present(NULL, NULL, NULL, NULL);
}







void SetupViewMatrices_CPIT()
{
	//----------------------------------------------------------------------
	// Set up the view matrix.
	// This defines which way the 'camera' will look at, and which way is up.
    D3DXVECTOR3 vCamera(0.0f, 0.0f, -20.0f);
    D3DXVECTOR3 vLookat(0.0f, 0.0f, 0.0f);
    D3DXVECTOR3 vUpVector(0.0f, 1.0f, 0.0f);
    D3DXMATRIX matView;
    D3DXMatrixLookAtLH( &matView, &vCamera, &vLookat, &vUpVector);
    m_pd3dDevice -> SetTransform(D3DTS_VIEW, &matView);
    //---------------------------------------------------------------------- 
	// Set up the projection matrix.
	// This transforms 2D geometry into a 3D space.
    D3DXMATRIX matProj;
    D3DXMatrixPerspectiveFovLH(&matProj, D3DX_PI/4, 1.0f, 1.0f, 100.0f);
    m_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);
}


//-----------------------------------------------------------------------------
// Initialise font objects for text rendering.

void SetupFonts()
{
	g_Arial_10_Bold_Font = new CD3DFont( _T("Arial"), 10, D3DFONT_BOLD);
	g_Arial_10_Bold_Font -> InitDeviceObjects(m_pd3dDevice);
	g_Arial_10_Bold_Font -> RestoreDeviceObjects();

	g_Arial_20_Bold_Font = new CD3DFont( _T("Courier New"), 13, D3DFONT_BOLD);
	g_Arial_20_Bold_Font -> InitDeviceObjects(m_pd3dDevice);
	g_Arial_20_Bold_Font -> RestoreDeviceObjects();

	g_Arial_50_Bold_Font = new CD3DFont( _T("Courier New"), 30, D3DFONT_BOLD);
	g_Arial_50_Bold_Font -> InitDeviceObjects(m_pd3dDevice);
	g_Arial_50_Bold_Font -> RestoreDeviceObjects();

    //====================================================================< ROCKET MOTOR >
	//-------------------------------------------------------< PARTICLE SYSTEM >
//	m_pParticleSystem->RestoreDeviceObjects( m_pd3dDevice );  
    //--------------------------------------------------------------------------- 

}

void LoadCockpit_Textures()
{
	//=========================================================================
    // Load and initialise the texture. for all the viesws of the cockpit
    //==============================< COCKPIT Bit map views >
    D3DXCreateTextureFromFileEx(m_pd3dDevice,"c2.bmp", 0, 0, 0, 0,
                         D3DFMT_UNKNOWN, 
						 D3DPOOL_MANAGED, 
						 D3DX_DEFAULT,
                         D3DX_DEFAULT, 
						 D3DCOLOR_XRGB(0,0,0), NULL, NULL, &g_pCockpit_Forward);
   //==============================< COCKPIT Bit map views >
}

//-----------------------------------------------------------------------------
// Set up the scene geometry.
HRESULT SetupGeometry()
{
	// check that each vertex buffer could be created & pointer to vertex buffer could be established.
	HRESULT hr;
    if (FAILED( hr = SetupGeometryCockpit()))
		return E_FAIL;
     //------------------------------------------------------------------
	return S_OK;
}



//================================================
// Render the transition screen pages
//------------------------------------------------
//=================================================
void Render_Show_Page(GameStateID State) // PLAY GAME
{
    // Clear the backbuffer .
    m_pd3dDevice -> Clear(0, NULL, D3DCLEAR_TARGET | D3DCLEAR_ZBUFFER, D3DCOLOR_XRGB(0, 0, 0), 1.0f, 0);
    // Begin the scene
    if (SUCCEEDED(m_pd3dDevice -> BeginScene()))
    {

	 //----------------------------------------------------<PROJECTION MATRIX VIEW>
    D3DXMATRIX matProj;

    D3DXVECTOR3 vCamera(0.0f, 0.0f, -20.0f);
    D3DXVECTOR3 vLookat(0.0f, 0.0f, 0.0f);
    D3DXVECTOR3 vUpVector(0.0f, 1.0f, 0.0f);
    D3DXMATRIX matView;
    D3DXMatrixLookAtLH( &matView, &vCamera, &vLookat, &vUpVector);
    m_pd3dDevice -> SetTransform(D3DTS_VIEW, &matView);


	float fscnRatio = 1.0f;
    D3DXMatrixPerspectiveFovLH( &matProj, 
		                       D3DX_PI * 0.275f, 
							   fscnRatio, 
							   -10.4f, 
							   10.0f);
	m_pd3dDevice -> SetTransform(D3DTS_PROJECTION, &matProj);

	D3DXMATRIX TranslateMat;
	
	D3DXMatrixTranslation(&TranslateMat, 0.0f, 0.8f, 1.0f);
	m_pd3dDevice -> SetTransform(D3DTS_WORLD, &TranslateMat);

	//D3DXMatrixTranslation(&TranslateMat, 0.0f, 0.0f, -20.0f);
	//m_pd3dDevice -> SetTransform(D3DTS_VIEW, &TranslateMat);

    //==================================================================< SHOW PAGE >
    // The section draws the page images on the screen
    //------------------------------------------------------------------------------
    // Enable alpha blending so we can use transparent textures
    m_pd3dDevice->SetRenderState(D3DRS_ALPHABLENDENABLE, FALSE); // on to display using Cockpit 
    // Enable alpha blending so we can use transparent textures
                

    // Select the texture, and initialise the texture stage state...

  //==============================================================<RENDER IMAGE DEPENDS ON THE GAME STATE>
    switch ( State )     // game state 
    {
      case LOGO_STATE: // display the software company logo intro
         m_pd3dDevice -> SetTexture(0, m_pLogo  ); // the logo or intro sequence                 	  
         break;
      case GAME_TITLE_STATE: // display this softwares title page
        m_pd3dDevice -> SetTexture(0, m_pGame_Title ); // Game title page image         
		break;

	 case GAME_WIN_STATE:
	   m_pd3dDevice -> SetTexture(0, m_pGame_WIN );	   
		   
       break;

	 case GAME_LOST_STATE:
	   m_pd3dDevice -> SetTexture(0, m_pGame_LOSE );	   
		   
       break;
	}
  
  //--------------------------------------------------------------------
  // Render the contents of the vertex buffer.
  m_pd3dDevice -> SetStreamSource(0, g_pVertexBuffer, 0, sizeof(CUSTOMVERTEX_CPIT));
  m_pd3dDevice -> SetFVF(D3DFVF_CUSTOMVERTEX_CPIT);
  m_pd3dDevice -> DrawPrimitive(D3DPT_TRIANGLELIST, 0, 2);
  m_pd3dDevice->SetRenderState(D3DRS_ALPHABLENDENABLE, FALSE); // switch off not display the Cockpit blend
  //==================================================================< SHOW PAGE >


    
       // End the scene.
        m_pd3dDevice -> EndScene();
    }
    // Present the backbuffer to the display.
    m_pd3dDevice -> Present(NULL, NULL, NULL, NULL);
}






void LoadShow_Page_Textures()
{
	//=========================================================================
    // Load and initialise the texture. for pages
    //==============================< DragonSoftare >
    D3DXCreateTextureFromFileEx(m_pd3dDevice,"DragonSoftware.bmp", 0, 0, 0, 0,
                         D3DFMT_UNKNOWN, 
						 D3DPOOL_MANAGED, 
						 D3DX_DEFAULT,
                         D3DX_DEFAULT, 
						 D3DCOLOR_XRGB(0,0,0), NULL, NULL, &m_pLogo );
	//==============================< TitlePage >
    D3DXCreateTextureFromFileEx(m_pd3dDevice,"TitlePage.bmp", 0, 0, 0, 0,
                         D3DFMT_UNKNOWN, 
						 D3DPOOL_MANAGED, 
						 D3DX_DEFAULT,
                         D3DX_DEFAULT, 
						 D3DCOLOR_XRGB(0,0,0), NULL, NULL, &m_pGame_Title);
//==============================< Win Game Image >
    D3DXCreateTextureFromFileEx(m_pd3dDevice,"win_game.bmp", 0, 0, 0, 0,
                         D3DFMT_UNKNOWN, 
						 D3DPOOL_MANAGED, 
						 D3DX_DEFAULT,
                         D3DX_DEFAULT, 
						 D3DCOLOR_XRGB(0,0,0), NULL, NULL, &m_pGame_WIN);
//==============================< Lose Game Image >
    D3DXCreateTextureFromFileEx(m_pd3dDevice,"lose_game.bmp", 0, 0, 0, 0,
                         D3DFMT_UNKNOWN, 
						 D3DPOOL_MANAGED, 
						 D3DX_DEFAULT,
                         D3DX_DEFAULT, 
						 D3DCOLOR_XRGB(0,0,0), NULL, NULL, &m_pGame_LOSE);


	
	
}


//------------------------------------------------------------------------------
// Initialise Direct Input

BOOL WINAPI SetupDirectInput(HINSTANCE g_hinst, HWND g_hwndMain)
{
    HRESULT hr;
    // Create the DirectInput object. 
    hr = DirectInput8Create(g_hinst, DIRECTINPUT_VERSION, IID_IDirectInput8, (void**)&g_lpDI, NULL); 

    if FAILED(hr) return FALSE; 

    // Retrieve a pointer to an IDirectInputDevice8 interface.
    hr = g_lpDI -> CreateDevice(GUID_SysKeyboard, &g_pDIKeyboardDevice, NULL); 

    if FAILED(hr) 
    { 
        CleanupDirectInput();
        return FALSE; 
    } 
    // Now that you have an IDirectInputDevice8 interface, get 
    // ready to use it. 
    // Set the data format using the predefined keyboard data format.
    hr = g_pDIKeyboardDevice -> SetDataFormat(&c_dfDIKeyboard); 
    if FAILED(hr) 
    { 
        CleanupDirectInput(); // Terminate Direct Input initialisation if an error is detected.
        return FALSE; 
    } 
    // Set the cooperative level 
    hr = g_pDIKeyboardDevice -> SetCooperativeLevel(g_hwndMain, DISCL_FOREGROUND | DISCL_NONEXCLUSIVE); 
    if FAILED(hr) 
    { 
        CleanupDirectInput(); 
        return FALSE; 
    }
	g_pDIKeyboardDevice -> Acquire();
    return TRUE; 
}

//-----------------------------------------------------------------------------
// Terminate Direct Input and clean up...

void WINAPI CleanupDirectInput() 
{ 
    if (g_lpDI) 
    { 
        if (g_pDIKeyboardDevice) 
        { 
			// Always unacquire device before calling Release(). 
            g_pDIKeyboardDevice -> Unacquire(); 
            g_pDIKeyboardDevice -> Release();
            g_pDIKeyboardDevice = NULL; 
        } 
        g_lpDI -> Release();
        g_lpDI = NULL; 
    } 
} 

//------------------------------------------------------------------------------------------
// Process keyboard inputs...
void WINAPI ProcessKeyboardInput()
{ 
	// Define a macro to represent the key detection predicate.
	#define KEYDOWN(name, key) (name[key] & 0x80) 
 	// Create a buffer (memory space) to contain the key press data from the keyboard.
	char     buffer[256];
	HRESULT  hr;
	// Clear the buffer for keyboard data - just in case.
	ZeroMemory(&buffer, 256);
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
		// Keyboard is re-acquired at this point, so read the data again.
		hr = g_pDIKeyboardDevice -> GetDeviceState(sizeof(buffer),(LPVOID)&buffer); 
	}
    //--------------------------------------------------- PITCH <U D Arrow >
	float frate  = 0.03f;
	float frate2 = 0.03f;

	
		//g_RotateSpeedX = 0.0f;
		g_RotateSpeedY = 0.0f;
		g_RotateSpeedZ = 0.0f;

		g_RotateAngleX = 0.0f;
		g_RotateAngleY = 0.0f;
		g_RotateAngleZ = 0.0f;


	if(m_controlLock == false)
	{
		if (KEYDOWN(buffer, DIK_DOWN))    
		{		
			g_RotateSpeedX = g_RotateSpeedX + 0.005f ;
			if(g_RotateSpeedX > 0.05f)
				g_RotateSpeedX = 0.05f;

			//g_RotateSpeedX -= frate;
		}
		else
		{
			if (KEYDOWN(buffer, DIK_UP))	
			{
				g_RotateSpeedX = g_RotateSpeedX - 0.005f;
				if(g_RotateSpeedX < -0.05f)
					g_RotateSpeedX = -0.05f;
			}
			else
			{
				if(g_RotateSpeedX > 0.0f)
					g_RotateSpeedX = g_RotateSpeedX - 0.005f;
				else
					g_RotateSpeedX = g_RotateSpeedX + 0.005f;
					
				if( (g_RotateSpeedX >= -0.005f) && (g_RotateSpeedX <= 0.005f) )
					g_RotateSpeedX = 0.0f;
			}
		}    
		//--------------------------------------------------- YAW <L R Arrow>
		if (KEYDOWN(buffer, DIK_N))	g_RotateSpeedY += frate;
		if (KEYDOWN(buffer, DIK_M))	g_RotateSpeedY -= frate;

		//-------------------------------------------------- ROLL
		// roll mode depend on the view ie cockpit or external satelite
		if (KEYDOWN(buffer, DIK_RIGHT))	{
		  if (g_icameraMode == 1) 
			  g_RotateSpeedZ -= frate; 
		   else
			  g_RotateSpeedZ += frate; 
		}   
		if (KEYDOWN(buffer, DIK_LEFT)) {
		  if (g_icameraMode == 1) 
			  g_RotateSpeedZ += frate;
		   else
			  g_RotateSpeedZ -= frate;
		}   
		//----------------------------------------------- THRUST FORWARD
		if (KEYDOWN(buffer, DIK_Z) ||KEYDOWN(buffer, DIK_RSHIFT) )
		{
			if( g_ThePlayer.g_Speed > -1.2f )
				g_ThePlayer.g_Speed -= 0.02f;
		}

		if (KEYDOWN(buffer, DIK_X) || KEYDOWN(buffer, DIK_RCONTROL) )	
		{
			if( g_ThePlayer.g_Speed < 1.2f )
				g_ThePlayer.g_Speed += 0.02f;
		}
		//---------------------------------------------- THRUST HORIZONTAL 
		if (KEYDOWN(buffer, DIK_W))	g_ThePlayer.g_SpeedH += 0.006f;
		if (KEYDOWN(buffer, DIK_U))	g_ThePlayer.g_SpeedH -= 0.006f;
		//------------------------------------------------
		if (KEYDOWN(buffer, DIK_T))	g_ThePlayer.g_sc_posY += frate2;
		if (KEYDOWN(buffer, DIK_Y))	g_ThePlayer.g_sc_posY -= frate2;
		//------------------------------------------------
		if (KEYDOWN(buffer, DIK_T))	g_ThePlayer.g_sc_posZ += frate2;
		if (KEYDOWN(buffer, DIK_Y))	g_ThePlayer.g_sc_posZ -= frate2;
		//===========================================================< CAMERA VIEW MODES >
		if (KEYDOWN(buffer, DIK_C ))  g_icameraMode = 1; // cockpitview
		if (KEYDOWN(buffer, DIK_F1 )) g_icameraMode = 1; // cockpitview
		if (KEYDOWN(buffer, DIK_F2 )) {  // external view 
			g_icameraMode = 2;           // external 
			m_CameraExPosition = 1;       // landing bay port 
		}
		if (KEYDOWN(buffer, DIK_F3 )) {  // external view 
			g_icameraMode = 2;           // external view 
			m_CameraExPosition = 2;
		}
		if (KEYDOWN(buffer, DIK_F4 )) {  // external view 
			g_icameraMode = 2;           // external view 
			m_CameraExPosition = 3;
		}

		if (KEYDOWN(buffer, DIK_S) && !m_bS_keyDown ) {   // cycle external views 
			g_icameraMode = 2;           // external view 
			if (m_CameraExPosition < 2) 
			  m_CameraExPosition++;
			else
			  m_CameraExPosition = 1;
			//-----------------------
			m_bS_keyDown = true;
		}

		if (!KEYDOWN(buffer, DIK_S) )
		{
			m_bS_keyDown = false;

		}
		
		//---------------------------------------------<Fire Laser Cannon >
		if (KEYDOWN(buffer, DIK_SPACE) && !m_bFire ) {    
			m_bFire = true;
			m_soundObject.SetPosition(0,0,0); 
			m_soundObject.PlaySegment(2 );   // Blaster sound
		}
	}	     
	
    //==============================================================<GAME STATE CHANGE >   
    if (KEYDOWN(buffer, DIK_RETURN) && !m_bReturn_keyDown) // change the gane state
    {
       switch ( m_nextState )     // game state 
       {
       case LOGO_STATE: // display the software company logo intro
           m_nextState = GAME_TITLE_STATE; // game state changes
           Render_Show_Page( m_nextState );  // Dragon Software 
          break;
       case GAME_TITLE_STATE: // display this softwares title page
            m_nextState =   GAME_ENTER_STATE; // flight sequence from the space station. 
			// run the sequence			
		    m_fTime = 0.0f;
            break;
	   case GAME_WIN_STATE: // display this softwares title page
            //m_nextState =   GAME_ENTER_STATE; // flight sequence from the space station. 
			// run the sequence			
		
		    
            break;
	   }
       m_bReturn_keyDown = true;
	}
    if (!KEYDOWN(buffer, DIK_RETURN)) {
	   m_bReturn_keyDown = false;
	}
	//terminate application
    if (KEYDOWN(buffer, DIK_ESCAPE)) {
		m_bQuit = true;
	}


}

//================================================================< FLIGHT SEQUENCES >
Animation_Sequence(AnimationID Sequence){
 
  if (m_bEngineStart) {
    //-----------------------------------------<START THE AROROCKET ENGINE >
    m_soundObject.SetPosition(0,0,0);          // central position 
    m_soundObject.PlaySegment( 1 );            // engine spool up sound 
    //-----------------------------------------< engine start sequence - panel indicators  >
    m_bEngineStart = false;                                
  }

    //-----------------------------------------< ROCKET ENGINE >
	//m_soundObject.SetRepeatSegmentTF(4,false); // loop the engine sound 
    //m_soundObject.PlaySegment( 4 );            // engine backgrpund sound 
    //-----------------------------------------< engine start sequence - panel indicators  >
    
    //-----------------------------------------< ROCKET ENGINE >

  
  switch (Sequence )
  {
    case FLIGHT_FROM_SPACESTATION:
      // Enter the flight sequence to enter the game
      // The space craft departs from the space station 
      //------------------------------------< SCRIPT SEQUENCE - INTRO >
      if ((m_fTime > 5.0f ) && (m_fTime < 10.0f )){
          g_icameraMode = 1;      // external mode   
		}
	  if ((m_fTime > 10.0f ) && (m_fTime < 13.0f )){ // vertical lift
        g_ThePlayer.g_SpeedV = + m_fTime * 0.005f;
	    g_icameraMode = 2;      // external mode 
	    m_CameraExPosition = 1; // external camera position
	  } 
	  if ((m_fTime > 13.0f ) && (m_fTime < 25.0f )){
        g_ThePlayer.g_SpeedV = 0.0f;   // stop vertical lift
	    g_ThePlayer.g_Speed = - m_fTime * 0.05f;
	    g_icameraMode = 2;      // external mode 
	    m_CameraExPosition = 2; // external camera position
	  }
	  if ((m_fTime > 25.0f ) && (m_fTime < 40.0f )) {
        g_icameraMode = 2;      // external mode 
        m_CameraExPosition = 4; // external camera position
	  }

	  //if (g_MeshSC15.m_matLocal._42 < -650) {
      if (m_fTime > 50) {
		m_nextState = GAME_ENTER_HYPERSPACE; // play the game. 
	    //m_nextState =  GAME_ASTROID_STATE;
        //m_nextState = GAME_PLAY_STATE; // play the game. 
		
		//-----------------------------------------< ROCKET ENGINE >
	    m_soundObject.SetRepeatSegmentTF(4,false); // loop the engine sound 
        m_soundObject.PlaySegment( 4 );            // engine backgrpund sound 
        //-----------------------------------------< engine start sequence - panel indicators  >

		//--------------------------------- < POSITION TO ENTER NEW ZONE > 
        g_ThePlayer.g_Speed = -6.0f; 
	    g_MeshSC15.m_matLocal._41 = 0;
	    g_MeshSC15.m_matLocal._42 = 0;
	    g_MeshSC15.m_matLocal._43 = 1800;
		//---------------------------------
		g_icameraMode = 2;      // external mode 
        m_CameraExPosition = 5; // external camera position

	  }
	  break;
 
	case  FLIGHT_IN_HYPERSPACE:
      // The hyperspace transition
	  
	  if (m_fTime > 60) {



        //m_nextState =  GAME_ASTROID_STATE;
        m_nextState = GAME_PLAY_STATE; // play the game. 
		//--------------------------------- < POSITION TO ENTER NEW ZONE > 	    
		g_ThePlayer.g_Speed = -1.0f; 
		g_MeshSC15.m_matLocal._41 = 0;
	    g_MeshSC15.m_matLocal._42 = 10;
	    g_MeshSC15.m_matLocal._43 =  1300;
		//---------------------------------
		g_icameraMode = 2;      // external mode 
        m_CameraExPosition = 5; // external camera position
		
	  }

	  break;

	case  FLIGHT_FROM_HYPERSPACE:

	  if ( (m_fTime > 60) && (m_fTime < 75) ) 
	  {


	  }
	  else
	  {
		g_icameraMode = 1;          // cockpit mode 
		m_controlLock = false;		// Unlock the controls
	  }

	  break;

} // end switch
	return 0;
} 











//================================================================< FLIGHT SEQUENCES >




//-----------------------------------------------------------------------------
// The window's message handling function.

LRESULT WINAPI MsgProc(HWND hWnd, UINT msg, WPARAM wParam, LPARAM lParam)
{
    switch (msg)
    {
        case WM_DESTROY:             // Exiting software 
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

int WINAPI WinMain(HINSTANCE hInst, HINSTANCE, LPSTR, int)
{
    // Register the window class
    WNDCLASSEX wc = {sizeof(WNDCLASSEX), CS_CLASSDC, MsgProc, 0L, 0L,
                     GetModuleHandle(NULL), NULL, NULL, NULL, NULL,
                     "DRAGON FORCE", NULL};
    RegisterClassEx(&wc);

    // Create the application's window
    HWND hWnd = CreateWindow("DRAGON FORCE", "DRAGON FORCE = Games Programming Assignment 05/05/2004",
                             WS_OVERLAPPEDWINDOW,
							 0, -22, 1024, 760,
                             GetDesktopWindow(), NULL, wc.hInstance, NULL);

    
	
    //===============================================< SOUND >
    m_soundObject.m_hInst = hInst;
	m_soundObject.Initialise( hWnd );

	m_soundObject.SetRepeatSegmentTF(0,true); // loop the background music 
    m_soundObject.PlaySegment(0);             // backgraound music
	
	m_soundObject.SetPosition(0,0,0); 
    //-----------------------------------------------< SOUND >	


	m_nextState =  LOGO_STATE;  // begin the game displaying the logo
	//m_nextState =  GAME_ENTER_STATE;  // --------------< DEVELOPMENT Entry point >
	//m_nextState = GAME_PLAY_STATE;  //GAME_ENTER_HYPERSPACE;
	//m_fTime = 60.0f;
    // Initialize Direct3D
    if (SUCCEEDED(SetupD3D(hWnd)))
    {
        if (SUCCEEDED( LoadMesh_Skybox() ) )
		{ 
		
		// Create the scene geometry
        if (SUCCEEDED(SetupGeometryCockpit()))
        {
			// Load the textures from the files into memory.	
			LoadShow_Page_Textures();  // transition pages 
			LoadCockpit_Textures();    // spacecraft cockpit 

           // Create the scene geometry
           if (SUCCEEDED( LoadMesh_Spacecraft_15()) )
		   {	
           if (SUCCEEDED( LoadMesh_Engine()) )
		   {
		   if (SUCCEEDED( LoadMesh_Spacecraft_Patrol()) ) // patrol spacecraft
		   {	
           if (SUCCEEDED( LoadMesh_Missile()) )
		   {	
 		   if (SUCCEEDED( LoadMesh_SpaceStation()) )
		   {
           if (SUCCEEDED( LoadMesh_HyperSpace() ) )
		   {
		   if (SUCCEEDED( LoadMesh_SupplyRepair()) ) // supply and repair
		   {
           if (SUCCEEDED( LoadMesh_AlienCity() ))
		   {

            // Clear the backbuffer .
            m_pd3dDevice -> Clear(0, NULL, D3DCLEAR_TARGET | D3DCLEAR_ZBUFFER, D3DCOLOR_XRGB(0, 0, 0), 1.0f, 0);
    
			//-----------------------------------------------------
			if (SUCCEEDED(SetupDirectInput(hInst, hWnd)))
			{
			  // Show the window
			  ShowWindow(hWnd, SW_SHOWDEFAULT);
			  UpdateWindow(hWnd);
			  //------------------------------------------------
		      SetupFonts(); 	        // Initialise the fonts used in the application.
              
			  SetupViewMatrices_CPIT(); // Define the viewpoint.

			  SetupLights();            // set up lights
             

			  //-----------------------------------------------< Message Loop >
              // Enter the message loop
			  MSG msg;
			  ZeroMemory(&msg, sizeof(msg));
			  while (msg.message != WM_QUIT && !m_bQuit)
			  {
				if (PeekMessage(&msg, NULL, 0U, 0U, PM_REMOVE))
				{
					TranslateMessage(&msg);
					DispatchMessage(&msg);
				}
		        else
				{
                 // LOGO_STATE, 
                 // GAME_TITLE_STATE, 
                 // GAME_MENU_STATE,
                 // PLAY_STATE,
                 // HIGHSCORE_STATE,
                 // NEWHIGHSCORE_STATE
			     switch ( m_nextState )     // game state 
                 {
                 case LOGO_STATE: // display the software company logo intro
                   Render_Show_Page( LOGO_STATE );  // Dragon Software 
                   break;
                 case GAME_TITLE_STATE: // display this softwares title page
		           Render_Show_Page( GAME_TITLE_STATE );  // Dragon Software 				   
                   break;
				 case GAME_ENTER_STATE:    // animation sequence 
                   Render();               // base station home base 
				   Animation_Sequence( FLIGHT_FROM_SPACESTATION ); 
                   break;
                 case GAME_ENTER_HYPERSPACE:  // animation sequence 				   
                   RenderHyperSpace();
				   Animation_Sequence( FLIGHT_IN_HYPERSPACE ); 
                   break;
                 case GAME_ASTROID_STATE:  // playing the game 
				   RenderAstroidField();   // refual in the astroid field 
                   break;
                 case GAME_PLAY_STATE:     // playing the game 				   
				   RenderAlienCity();      // Space Battle  zone Dragon force 
				   Animation_Sequence(FLIGHT_FROM_HYPERSPACE);
                   break;
				 // Game conditons
				 case GAME_WIN_STATE: // display the software company logo intro
                   Render_Show_Page( GAME_WIN_STATE );  // Dragon Software 
                   break;
   				 case GAME_LOST_STATE: // display the software company logo intro
                   Render_Show_Page( GAME_LOST_STATE );  // Dragon Software 
                   break;

				 }
                m_fTime = m_fTime + 0.05f; // time 
           	    ProcessKeyboardInput();

                     //------------------------------------< SCRIPT SEQUENCE - INTRO >
				}
			  }
			 //-----------------------------------------------< Message Loop >
			}
		   }  
		  } 
		  }
		  }  
		  } 
		  } 
		 } 
	   }  
    }
		}
	}
	CleanUp();
    UnregisterClass("Meshes", wc.hInstance);
    return 0;
}




			



