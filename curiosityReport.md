# Docker Containers and containerd

For this curiosity report, I decided to try to learn more about containerd. I use Docker at work and for this course, and I have heard the term containerd before and I thought it was a competitor to Docker. I wanted to learn what it was. Once I learned more about what it was, I decided that some experimentation that might be useful would be to try to log parts of the process of setting up a container so that I could better figure out what is in charge of which part of the process.

The reason Docker is interesting to me is because once we started using Docker at work instead of virtual environments, life got so much easier, so I have a great respect for Docker and the way it homogenizes the development environment across machines. I figured that more knowledge about Docker would serve me well at my current job and prove useful to me in the future as I will surely run into Docker containers again over the course of my career.

## Docker vs containerd

Docker has some [official documentation](https://www.Docker.com/blog/containerd-vs-Docker/) on the topic. I started by reading through this and looking up terms that I wasn't familiar with. I've heard of the kernel but I wasn't absolutely sure what was meant by referring to containerd as a runtime. I now know that that in this context it basically means that it's something that executes code at runtime. It sets up the basics of the container and then Docker handles its own things. Basically, containerd helps abstract away a lot of processes that Docker needs to get up and working. It also helps start, stop, and create containers.

containerd is also used outside of Docker by Kubernetes and a few other things, but I mostly wanted to focus on the Docker part.

Containerd apparently "sits on top of" the OS and then the Docker Engine sits on top of containerd. They adhere to something called the Open Container Initiative (OCI), which I believe is the format followed to keep containers standard across operating systems. The "How Docker interacts with containerd" section is directly taken from the documentation and does a good job explaining how they work together:

### How Docker interacts with containerd

- After you select enter, the Docker CLI will send the run command and any command-line arguments to the Docker daemon (Dockerd) via REST API call.
- Dockerd will parse and validate the request, and then it will check that things like container images are available locally. If they’re not, it will pull the image from the specified registry.
- Once the image is ready, Dockerd will shift control to containerd to create the container from the image.
- Next, containerd will set up the container environment. This process includes tasks such as setting up the container file system, networking interfaces, and other isolation features.
- containerd will then delegate running the container to runc using a shim process. This will create and start the container.
- Finally, once the container is running, containerd will monitor the container status and manage the lifecycle accordingly.

## Experimentation

From here, now that I have a bit more information about containerd and Docker and how they interact, I wanted to try to devise an experiment that would demonstrate the difference to me a bit. Ideally I would be able to do something and kind of follow the process described above. At this point I am documenting this live, and I am deciding to feed that process to an AI and ask it to help devise an experiment that will let me walk through the process myself and see how it works in real time.

It had a lot of useless stuff to say for a while, as AI almost always does. Eventually, we landed on displaying the Docker logs in one PowerShell terminal and displaying the Containerd logs in another. My local setup uses Rancher Desktop (for work) so it wasn't as straightforward as I hoped that it would be.

First and foremost, I had to create a container with `Docker run -d --name containerd-experiment alpine sleep 600`

Once I had both logs tracking, I ran `Docker stop containerd-experiment`, waited a few moments for it to stop, then ran `Docker start containerd-experiment` and watched the logs to see what was doing what.

On one terminal I ran this:

- PS C:\Users\kylea> `wsl -d rancher-desktop -u root -- tail -f /mnt/c/Users/kylea/AppData/Local/rancher-desktop/logs/Docker.log`

And then here were the logs:

time="2026-12-04T18:19:30.703398462-07:00" level=info msg="sbJoin: gwep4 ''->'5871dfada63a', gwep6 ''->''" eid=5871dfada63a ep=containerd-experiment net=bridge nid=5320378af819
time="2026-12-04T18:22:43.687810339-07:00" level=info msg="Container failed to exit within 10s of signal 15 - using the force" container=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24
time="2026-12-04T18:22:43.783664213-07:00" level=info msg="received task-delete event from containerd" container=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 module=libcontainerd namespace=moby topic=/tasks/delete type="*events.TaskDelete"
time="2026-12-04T18:22:43.784663413-07:00" level=info msg="shim disconnected" id=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 namespace=moby
time="2026-12-04T18:22:43.785248813-07:00" level=info msg="cleaning up after shim disconnected" id=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 namespace=moby
time="2026-12-04T18:22:43.787493312-07:00" level=info msg="cleaning up dead shim" id=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 namespace=moby
time="2026-12-04T18:22:51.657591114-07:00" level=info msg="connecting to shim 051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24" address="unix:///run/containerd/s/6c8f6d1e491d1533fe23a44234a94360dedba668ebe2c3a952da9010266e7e17" namespace=moby protocol=ttrpc version=3
time="2026-12-04T18:22:51.784361580-07:00" level=warning msg="Failed to read stp_state file \"/sys/class/net/Docker0/bridge/stp_state\"" eid=c2548839b6a4 ep=containerd-experiment error="open /sys/class/net/Docker0/bridge/stp_state: no such file or directory" net=bridge nid=5320378af819 veth=vethbd806bf
time="2026-12-04T18:22:51.784629580-07:00" level=warning msg="Failed to open port state file, waiting for 20ms" eid=c2548839b6a4 ep=containerd-experiment net=bridge nid=5320378af819 port=/sys/class/net/Docker0/brif/veth3d63c2b/state veth=vethbd806bf
time="2026-12-04T18:22:51.813099873-07:00" level=info msg="sbJoin: gwep4 ''->'c2548839b6a4', gwep6 ''->''" eid=c2548839b6a4 ep=containerd-experiment net=bridge nid=5320378af819
time="2026-12-04T18:30:46.097804138-07:00" level=info msg="Container failed to exit within 10s of signal 15 - using the force" container=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24
time="2026-12-04T18:30:46.183997936-07:00" level=info msg="shim disconnected" id=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 namespace=moby
time="2026-12-04T18:30:46.184509936-07:00" level=info msg="cleaning up after shim disconnected" id=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 namespace=moby
time="2026-12-04T18:30:46.184783736-07:00" level=info msg="received task-delete event from containerd" container=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 module=libcontainerd namespace=moby topic=/tasks/delete type="*events.TaskDelete"
time="2026-12-04T18:30:46.185258035-07:00" level=info msg="cleaning up dead shim" id=051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24 namespace=moby
time="2026-12-04T18:31:10.066225070-07:00" level=info msg="connecting to shim 051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24" address="unix:///run/containerd/s/6c8f6d1e491d1533fe23a44234a94360dedba668ebe2c3a952da9010266e7e17" namespace=moby protocol=ttrpc version=3
time="2026-12-04T18:31:10.156691369-07:00" level=warning msg="Failed to read stp_state file \"/sys/class/net/Docker0/bridge/stp_state\"" eid=4cd068653635 ep=containerd-experiment error="open /sys/class/net/Docker0/bridge/stp_state: no such file or directory" net=bridge nid=5320378af819 veth=vethfcdc911
time="2026-12-04T18:31:10.157015569-07:00" level=warning msg="Failed to open port state file, waiting for 20ms" eid=4cd068653635 ep=containerd-experiment net=bridge nid=5320378af819 port=/sys/class/net/Docker0/brif/veth774ff0f/state veth=vethfcdc911
time="2026-12-04T18:31:10.183630069-07:00" level=info msg="sbJoin: gwep4 ''->'4cd068653635', gwep6 ''->''" eid=4cd068653635 ep=containerd-experiment net=bridge nid=5320378af819

In the next PowerShell terminal I ran this:

- PS C:\Users\kylea> `wsl -d rancher-desktop -u root -- ctr --address /var/run/Docker/containerd/containerd.sock events`

And then here were the logs:

2026-12-05 01:30:46.160541336 +0000 UTC moby /tasks/exit {"container_id":"051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24","id":"051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24","pid":1052,"exit_status":137,"exited_at":{"seconds":1796434246,"nanos":153271136}}
2026-12-05 01:30:46.183016736 +0000 UTC moby /tasks/delete {"container_id":"051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24","pid":1052,"exit_status":137,"exited_at":{"seconds":1796434246,"nanos":153271136}}
2026-12-05 01:30:46.203723935 +0000 UTC moby /containers/delete {"id":"051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24"}
2026-12-05 01:31:10.05293657 +0000 UTC moby /containers/create {"id":"051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24","image":"Docker.io/library/alpine:latest","runtime":{"name":"io.containerd.runc.v2","options":{"type_url":"containerd.runc.v1.Options","value":"MgRydW5jOhwvdmFyL3J1bi9kb2NrZXIvcnVudGltZS1ydW5j"}}}
2026-12-05 01:31:10.136407069 +0000 UTC moby /tasks/create {"container_id":"051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24","bundle":"/var/run/Docker/containerd/daemon/io.containerd.runtime.v2.task/moby/051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24","io":{"stdout":"/var/run/Docker/containerd/051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24/051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24-stdout","stderr":"/var/run/Docker/containerd/051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24/051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24-stderr"},"pid":1342}
2026-12-05 01:31:10.204003169 +0000 UTC moby /tasks/start {"container_id":"051afc20267ab6d33f6bd2cdc5c669da60853eb41ac945195f688e9a8735ff24","pid":1342}

The most interesting part of this was the containerd logs, because we can kind of see it delegating various tasks. /tasks/delete, /containers/delete, /containers/create, /tasks/create, /tasks/start. And then we can see the Docker tasks executing in the other terminal.

## Final thoughts

Overall, this was an interesting experiment that also taught me a few things outside of what I thought I knew about Docker. I guess Rancher Desktop does a few things on its own that are a bit different from just a standard Docker setup which made the experimentation a bit more complicated. I had hoped that it might be much easier to follow the containerd logs, but the initial commands that AI thought would be useful weren't working, and I believe that was because of my current set up, but I was able to get there in the end.

All told, I certainly didn't uncover anything that the people at Docker didn't already know, but it was a fun experiment to see how containerd and Docker work hand in hand to make containers work. Prior to this I assumed that Docker just handled all of that stuff itself.
